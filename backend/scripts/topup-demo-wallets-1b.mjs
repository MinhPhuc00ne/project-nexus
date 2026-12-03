#!/usr/bin/env node
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(here, '..');
const repoRoot = path.resolve(backendDir, '..');
const require = createRequire(path.join(backendDir, 'package.json'));

const dotenv = require('dotenv');
const { PrismaPg } = require('@prisma/adapter-pg');
const {
  Prisma,
  PrismaClient,
  Role,
  WalletTransactionStatus,
  WalletTransactionType,
  WalletType,
} = require('@prisma/client');
const { Pool } = require('pg');

const TARGET_BALANCE = 1_000_000_000;

dotenv.config({ path: path.join(repoRoot, '.env'), quiet: true });
dotenv.config({ path: path.join(backendDir, '.env'), quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to run wallet:topup-1b');
}

const pool = new Pool({
  connectionString,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  let createdWallets = 0;
  let toppedUpWallets = 0;

  await prisma.$transaction(async (tx) => {
    const members = await tx.user.findMany({
      where: {
        role: { in: [Role.BUYER, Role.SELLER] },
      },
      select: {
        id: true,
        email: true,
        role: true,
        wallet: {
          select: {
            id: true,
            balance: true,
            walletType: true,
          },
        },
      },
    });

    for (const member of members) {
      let wallet = member.wallet;

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            userId: member.id,
            walletType: WalletType.USER_WALLET,
            balance: 0,
            lockedBalance: 0,
            currency: 'VND',
          },
          select: {
            id: true,
            balance: true,
            walletType: true,
          },
        });
        createdWallets += 1;
      }

      if (wallet.walletType !== WalletType.USER_WALLET) {
        continue;
      }

      const currentBalance = Number(wallet.balance);
      if (currentBalance < TARGET_BALANCE) {
        const delta = new Prisma.Decimal(TARGET_BALANCE).minus(wallet.balance);
        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { increment: delta },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            amount: delta,
            type: WalletTransactionType.DEPOSIT,
            status: WalletTransactionStatus.SUCCESS,
            description: 'Demo wallet top-up to 1,000,000,000 VND',
          },
        });

        toppedUpWallets += 1;
      }
    }
  });

  console.info(
    `Top-up complete: created ${createdWallets} USER_WALLET(s), topped up ${toppedUpWallets} wallet(s) to ${TARGET_BALANCE.toLocaleString('en-US')} VND.`,
  );
}

main()
  .catch((error) => {
    console.error('Failed to top up demo wallets:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
