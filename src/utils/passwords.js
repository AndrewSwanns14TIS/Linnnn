import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/** пароли хранятся только как bcrypt-хеш */
export function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
