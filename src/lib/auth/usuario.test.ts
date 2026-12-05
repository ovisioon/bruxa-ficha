import { describe, expect, it } from "vitest";

import {
  DOMINIO_INTERNO,
  emailInterno,
  normalizarUsername,
  usernameDoEmailInterno,
  validarSenha,
  validarUsername,
} from "./usuario";

describe("validação de nome de usuário", () => {
  it("aceita nomes válidos", () => {
    expect(validarUsername("corvo")).toBeNull();
    expect(validarUsername("mestra.das.raizes")).toBeNull();
    expect(validarUsername("a".repeat(24))).toBeNull();
  });

  it("rejeita tamanhos fora do limite", () => {
    expect(validarUsername("ab")).toMatch(/entre 3 e 24/);
    expect(validarUsername("a".repeat(25))).toMatch(/entre 3 e 24/);
  });

  it("rejeita caracteres inválidos (acentos, espaços, @)", () => {
    expect(validarUsername("bruxa branca")).toMatch(/letras sem acento/);
    expect(validarUsername("corvo@pena")).toMatch(/letras sem acento/);
  });

  it("normaliza espaços e maiúsculas", () => {
    expect(normalizarUsername("  Corvo_Da_Névoa ")).toBe("corvo_da_névoa");
  });
});

describe("e-mail sintético interno", () => {
  it("faz ida e volta username → e-mail → username", () => {
    const email = emailInterno("corvo");
    expect(email).toBe(`corvo@ficha-bruxaria.com`);
    expect(usernameDoEmailInterno(email)).toBe("corvo");
  });

  it("ignora e-mails que não são do domínio interno", () => {
    expect(usernameDoEmailInterno("alguem@gmail.com")).toBeNull();
    expect(usernameDoEmailInterno(null)).toBeNull();
  });

  it("valida senha com mínimo de 6 caracteres", () => {
    expect(validarSenha("abc")).toMatch(/pelo menos 6/);
    expect(validarSenha("abcdef")).toBeNull();
  });
});
