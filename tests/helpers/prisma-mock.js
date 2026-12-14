/**
 * общий мок prisma client для модульных тестов.
 * сервисы импортируются через await import после регистрации мока (esm-режим jest).
 */
import { jest } from "@jest/globals";
import { mockDeep } from "jest-mock-extended";

export const prismaMock = mockDeep();

jest.unstable_mockModule("../../src/lib/prisma.js", () => ({ prisma: prismaMock }));
