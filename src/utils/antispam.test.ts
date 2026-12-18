import { describe, it, expect } from "vitest";
import { isSpam } from "../../supabase/functions/_shared/antispam";
const real = "Bonjour, nous organisons un festival à Chalon et aimerions accueillir votre spectacle en juillet.";
describe("antispam formulaires", () => {
  it("laisse passer un vrai message", () => expect(isSpam({ text: real, elapsedMs: 40000 })).toBe(false));
  it("ne rejette pas un champ piège rempli seul (autofill)", () => expect(isSpam({ text: real, honeypot: "x", elapsedMs: 40000 })).toBe(false));
  it("rejette un envoi en moins de 2,5 s", () => expect(isSpam({ text: real, elapsedMs: 800 })).toBe(true));
  it("rejette 3 liens ou plus", () => expect(isSpam({ text: "http://a.com http://b.com www.c.com", elapsedMs: 40000 })).toBe(true));
  it("rejette les mots typiques de spam", () => expect(isSpam({ text: "Best SEO service for you", elapsedMs: 40000 })).toBe(true));
  it("laisse passer une demande venant de Pornic ou Pornichet", () =>
    expect(isSpam({ text: "Mairie de Pornichet \n Pornic \n Nous aimerions programmer votre spectacle.", elapsedMs: 40000 })).toBe(false));
  it("laisse passer une salle appelée Casino", () =>
    expect(isSpam({ text: "Théâtre du Casino \n Casino de Paris \n Disponible le 12 juillet ?", elapsedMs: 40000 })).toBe(false));
  it("rejette toujours les mots de spam entiers", () =>
    expect(isSpam({ text: "Play at our online casino and buy NFT today", elapsedMs: 40000 })).toBe(true));
});

import { rejectionReasons, buildSpamLogRow } from "../../supabase/functions/_shared/antispam";
describe("journal antispam", () => {
  it("donne la raison du rejet", () => expect(rejectionReasons({ text: real, elapsedMs: 800 })).toEqual(["too_fast"]));
  it("ne journalise rien pour un message accepté", () => expect(rejectionReasons({ text: real, honeypot: "x", elapsedMs: 40000 })).toEqual([]));
  it("garde le texte, l'expéditeur et la raison", () => {
    const row = buildSpamLogRow({ source: "contact", reasons: ["links"], name: " Zoé ", email: "z@ex.fr", fields: [["Sujet", "Devis"], ["Vide", ""], ["Message", real]] });
    expect(row).toMatchObject({ source: "contact", reasons: ["links"], sender_name: "Zoé", sender_email: "z@ex.fr", form_id: null });
    expect(row.content).toBe(`Sujet : Devis\nMessage : ${real}`);
  });
  it("borne la taille enregistrée", () => expect(buildSpamLogRow({ source: "form", reasons: ["script"], fields: [["m", "a".repeat(50000)]], formId: "pas-un-id" }).content.length).toBeLessThanOrEqual(8000));
});
