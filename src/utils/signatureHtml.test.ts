import { describe, it, expect } from "vitest";
import { signatureLineBreaks } from "../../supabase/functions/_shared/signatureHtml";

const typed = `Laurent Guillet\n+33 6 00 00 00 00\nCompagnie Fatras\nBooking@fatras.net\n<div>autre@exemple.fr</div><div><a href="https://fatras.net">fatras.net</a>\n<a href="https://facebook.com/fatras">Facebook</a></div>`;
const template = `<div style="font-size: 14px;">\n  <div style="margin: 20px 0;">\n    <img src="https://exemple.fr/p.jpg" alt="Photo" />\n    <div>[Votre Nom]</div>\n    <div style="margin: 10px 0;">\n      <a href="https://a.fr">Facebook</a>\n      <a href="https://b.fr">Instagram</a>\n      <a href="https://c.fr">YouTube</a>\n    </div>\n  </div>\n</div>`;
const table = `<table>\n<tbody>\n<tr>\n<td><span>Nom</span>\n<a href="https://a.fr">Site</a></td>\n</tr>\n</tbody>\n</table>`;

describe("retours à la ligne des signatures", () => {
  it("garde les lignes tapées à la main, même mêlées à du HTML", () => {
    const out = signatureLineBreaks(typed);
    expect(out).toContain("Laurent Guillet<br/>+33 6 00 00 00 00<br/>Compagnie Fatras<br/>Booking@fatras.net<div>");
    expect(out).toContain("fatras.net</a><br/><a");
    expect(out).not.toContain("\n");
  });
  it("ne touche pas au modèle par défaut, déjà en HTML", () => expect(signatureLineBreaks(template)).toBe(template));
  it("ne touche pas à une signature en tableau collée", () => expect(signatureLineBreaks(table)).toBe(table));
});
