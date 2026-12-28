import "dotenv/config";
import { defineConfig as ormConfig, prisma7Schema, postgres17, postgresDriver } from "@prisma/orm-postgres/config";
import { defineConfig } from "@prisma/composer/config";
import { nodeBuild } from "@prisma/composer/node/control";
import { nextjsBuild } from "@prisma/composer/nextjs/control";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";
import { definePrismaConfig } from "prisma/config";

export default definePrismaConfig({
  orm: ormConfig({
    // The Prisma ORM 7 schema, read as the data contract.
    contract: prisma7Schema("prisma/schema.prisma", { requiredCapabilities: [...postgres17, ...postgresDriver] }),
    output: "src/prisma",
    db: { connection: process.env.DATABASE_URL ?? "postgresql://build:build@localhost:5432/build" },
  }),
  deploy: defineConfig({
    entry: "./module.mjs",
    extensions: [prismaCloud(), nodeBuild(), nextjsBuild()],
    state: prismaState(),
  }),
});
