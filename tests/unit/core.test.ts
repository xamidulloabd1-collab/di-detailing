import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPhone, normalizeUzPhone } from "../../src/lib/phone";
import { orderKeyboard, orderMessage } from "../../src/lib/telegram";
import { portfolioSchema } from "../../src/lib/validation/admin";

test("Uzbek phone numbers are normalised", () => {
  for (const v of ["+998 91 471 20 00", "998914712000", "91 471-20-00", "(91) 471 20 00"])
    assert.equal(normalizeUzPhone(v), "+998914712000", v);
  for (const v of ["12345", "+7 900 123 45 67", "abc914712000", "+998 01 471 20 00", ""])
    assert.equal(normalizeUzPhone(v), null, v);
  assert.equal(formatPhone("+998901234567"), "+998 90 123 45 67");
});

test("Telegram message escapes customer input and offers only other statuses", () => {
  const text = orderMessage({ id: "x", orderNumber: 1024, customerName: "<b>Ali</b>", customerPhone: "+998901234567",
    message: "a & b", status: "NEW", service: { title: "Keramik qoplama" } }, "G‘uzor tumani");
  assert.match(text, /&lt;b&gt;Ali&lt;\/b&gt;/);
  assert.match(text, /a &amp; b/);
  assert.match(text, /#1024/);
  assert.equal(orderKeyboard("x", "NEW").inline_keyboard.length, 4);
  assert.equal(orderKeyboard("x", "CONFIRMED").inline_keyboard.length, 3);
  for (const [button] of orderKeyboard("c".repeat(25), "NEW").inline_keyboard)
    assert.ok(Buffer.byteLength(button!.callback_data) <= 64);
});

test("portfolio form validates each media type from only its own fields", () => {
  const base = { title: "Sinov", description: "", categoryId: "", sortOrder: "0" };
  const file = "/uploads/a.webp";
  assert.ok(portfolioSchema.safeParse({ ...base, type: "IMAGE", mediaUrl: file }).success);
  assert.ok(portfolioSchema.safeParse({ ...base, type: "VIDEO", mediaUrl: file, posterUrl: "" }).success);
  assert.ok(portfolioSchema.safeParse({ ...base, type: "BEFORE_AFTER", beforeUrl: file, afterUrl: file }).success);
  assert.ok(!portfolioSchema.safeParse({ ...base, type: "BEFORE_AFTER", beforeUrl: file }).success);
  assert.ok(!portfolioSchema.safeParse({ ...base, type: "IMAGE", mediaUrl: "https://evil.example/x.jpg" }).success);
});
