/**
 * Общий мок Prisma Client для модульных тестов сервисов.
 * unstable_mockModule обязателен в ESM-режиме Jest (vm-modules).
 * Сервисы импортируются ТОЛЬКО через await import ПОСЛЕ регистрации мока.
 */
import { jest } from "@jest/globals";
import { mockDeep } from "jest-mock-extended";

export const prismaMock = mockDeep();

jest.unstable_mockModule("../../src/lib/prisma.js", () => ({ prisma: prismaMock }));
