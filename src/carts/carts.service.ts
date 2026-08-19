import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart.dto';

const CART_INCLUDE = {
  user: { select: { id: true, name: true, email: true } },
  items: { include: { product: true }, orderBy: { id: 'asc' as const } },
};

@Injectable()
export class CartsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.cart.findMany({
      include: CART_INCLUDE,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const cart = await this.prisma.cart.findUnique({
      where: { id },
      include: CART_INCLUDE,
    });
    if (!cart) throw new NotFoundException(`Cart ${id} not found`);
    return cart;
  }
  private async getOrCreateCart(userId: number) {
    const existing = await this.prisma.cart.findUnique({
      where: { userId: userId },
    });
    if (existing) {
      return existing;
    } else {
      return this.prisma.cart.create({
        data: { userId: userId },
      });
    }
  }
  private async getUserCart(userId: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw new NotFoundException(`User ${userId} has no cart`);
    return cart;
  }
  async addProduct(userId: number, dto: AddCartItemDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User ${userId} not found`);
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product)
      throw new NotFoundException(`Product ${dto.productId} not found`);
    const cart = await this.getOrCreateCart(userId);
    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId: dto.productId },
      },
    });
    let newQuantity = 0;
    if (!existingItem) {
      newQuantity = dto.quantity;
    } else {
      newQuantity = existingItem.quantity + dto.quantity;
    }
    if (product.stock < newQuantity) {
      throw new UnprocessableEntityException(
        `${product.name} has quantity more than the stock while the available is ${product.stock}`,
      );
    }
    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      update: { quantity: newQuantity },
      create: {
        cartId: cart.id,
        productId: dto.productId,
        quantity: newQuantity,
      },
    });
    return this.findOne(cart.id);
  }

  async updateProductQuantity(
    userId: number,
    productId: number,
    dto: UpdateCartItemDto,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User ${userId} not found`);
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException(`Product ${productId} not found`);
    const cart = await this.getUserCart(userId);
    const productInCart = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId: productId },
      },
    });
    if (!productInCart) {
      throw new NotFoundException(`Product ${productId} not found in cart`);
    }
    if (product.stock < dto.quantity) {
      throw new UnprocessableEntityException(
        `${product.name} has quantity more than the stock while the available is ${product.stock}`,
      );
    }
    await this.prisma.cartItem.update({
      where: { id: productInCart.id },
      data: { quantity: dto.quantity },
    });
    return this.findOne(cart.id);
  }
  async removeProduct(userId: number, productId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User ${userId} not found`);

    const cart = await this.getUserCart(userId);

    const productInCart = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    if (!productInCart) {
      throw new NotFoundException(`Product ${productId} not found in cart`);
    }

    await this.prisma.cartItem.delete({ where: { id: productInCart.id } });

    return this.findOne(cart.id);
  }
  async remove(id: number) {
    const cart = await this.prisma.cart.findUnique({ where: { id } });
    if (!cart) throw new NotFoundException(`Cart ${id} not found`);

    await this.prisma.cart.delete({ where: { id } });
    return { message: `Cart ${id} deleted` };
  }
}
