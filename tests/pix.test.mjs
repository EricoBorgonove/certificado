import assert from "node:assert/strict";
import { test } from "node:test";
import { PIX } from "../shared/pix.js";

/** CRC-16/CCITT-FALSE, the check that ends every Pix code. */
function crc16(text) {
  let crc = 0xffff;
  for (const byte of Buffer.from(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

test("o código Pix está íntegro e é da chave e do recebedor mostrados na tela", () => {
  assert.equal(PIX.code.slice(-4), crc16(PIX.code.slice(0, -4)));
  assert.ok(PIX.code.includes(`01${PIX.key.length}${PIX.key}`));
  assert.ok(PIX.code.includes(`59${PIX.receiver.length}${PIX.receiver.toUpperCase()}`));
});
