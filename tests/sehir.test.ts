/** Şehrin geometrisi: pencere sayısı ve yeri veriden çıkar, ölçek uçlarda bozulmaz. */
import { describe, expect, it } from "vitest";
import { keepOrder, nextWindow, planBuilding, stars, type Floor } from "@/lib/city";
import type { Mark, SeriesProgress } from "@/lib/progress";

const floor = (seasonNumber: number, text: string): Floor => ({
    seasonNumber, marks: [...text].map((c): Mark => (c === "x" ? "seen" : c === "." ? "open" : "unaired")),
});
const progress = (...floors: Floor[]) =>
    ({ seasons: floors.map((f) => ({ ...f, watched: f.marks.filter((m) => m === "seen").length })) }) as unknown as SeriesProgress;
const count = (path: string) => path.split("M").length - 1;

describe("bina", () => {
    it("her bölüm bir penceredir ve rengi kendi durumundan gelir", () => {
        const p = planBuilding(95396, [floor(1, "xxxxxxxxx"), floor(2, "xx.x..----")], 300);
        expect(p.counts).toEqual({ seen: 12, open: 3, unaired: 4 });
        expect(count(p.lit.join(""))).toBe(12);
        expect(count(p.dark)).toBe(3);
        expect(count(p.unaired)).toBe(4);
        expect(p.roof).toBe("vinc");
    });
    it("ilk sezon en alttadır; pencereler binanın içinde kalır ve üst üste binmez", () => {
        const p = planBuilding(1, [floor(1, "x".repeat(22)), floor(2, ".".repeat(13))], 300);
        expect(p.at(1, 0)!.y).toBeGreaterThan(p.at(2, 0)!.y);
        const all = [...Array.from({ length: 22 }, (_, i) => p.at(1, i)!), ...Array.from({ length: 13 }, (_, i) => p.at(2, i)!)];
        for (const s of all) {
            expect(s.x).toBeGreaterThan(0);
            expect(s.x + p.window.w).toBeLessThan(p.width);
            expect(s.y).toBeGreaterThan(0);
            expect(s.y + p.window.h).toBeLessThanOrEqual(p.height - p.base);
        }
        expect(new Set(all.map((s) => `${s.x}|${s.y}`)).size).toBe(35);
    });
    it.each([300, 200, 120])("uçlar %i boyunda sığar: tek bölüm, 24 sezon, 1.100 bölüm", (max) => {
        const one = planBuilding(1, [floor(1, ".")], max);
        const simpsons = planBuilding(456, Array.from({ length: 24 }, (_, i) => floor(i + 1, "x".repeat(22))), max);
        const piece = planBuilding(37854, Array.from({ length: 21 }, (_, i) => floor(i + 1, "x".repeat(52))), max);
        const normal = planBuilding(5, [floor(1, "xxxxxxxxxx"), floor(2, "..........")], max);
        for (const p of [one, simpsons, piece, normal]) expect(p.height).toBeLessThanOrEqual(max * 1.15);
        // Dev dizi komşusunun iki buçuk katından geniş olmaz, tek bölümlük dizi de kaybolmaz.
        expect(simpsons.width / normal.width).toBeLessThan(2.6);
        expect(one.height).toBeGreaterThan(max * 0.12);
        expect(count(piece.lit.join(""))).toBe(21 * 52);
    });
    it("aynı dizi her çizimde aynı binadır", () => {
        const [a, b] = [planBuilding("7", [floor(1, "x..")], 300), planBuilding("7", [floor(1, "xx.")], 300)];
        expect([a.material, a.facade]).toEqual([b.material, b.facade]);
    });
});

describe("sıradaki pencere", () => {
    it("son izlenenin arkası, yoksa ilk boşluk, yoksa yok", () => {
        expect(nextWindow(progress(floor(1, "xx.x.."), floor(2, "....")))).toEqual({ season: 1, index: 4 });
        expect(nextWindow(progress(floor(1, "x.x"), floor(2, "xx")))).toEqual({ season: 1, index: 1 });
        expect(nextWindow(progress(floor(1, "xx"), floor(2, "--")))).toBeNull();
        expect(nextWindow(progress(floor(1, "..")))).toEqual({ season: 1, index: 0 });
    });
    it("yarım kalan bölüm öne geçer, sonrası izlendiyse geçmez", () => {
        expect(nextWindow(progress(floor(1, "x....")), { season: 1, episode: 4 })).toEqual({ season: 1, index: 3 });
        expect(nextWindow(progress(floor(1, "x...x.")), { season: 1, episode: 4 })).toEqual({ season: 1, index: 5 });
    });
});

describe("gök ve sıra", () => {
    it("her film bir yıldızdır, başlığın arkasına düşmez", () => {
        const s = stars(312);
        expect(s).toHaveLength(312);
        expect(s.some((p) => p.x < 58 && p.y < 45.9)).toBe(false);
    });
    it("işaretlenen dizi yerinden oynamaz, yeni gelen başa eklenir", () => {
        expect(keepOrder(["a", "b", "c"], ["c", "n", "a"])).toEqual(["n", "a", "c"]);
    });

    it('binlerce bölümlük dizi de ölçüyü aşmaz ve her bölümün penceresi vardır', () => {
        const seasons = Array.from({ length: 44 }, (_, i) => ({ seasonNumber: i + 1, marks: Array.from({ length: 168 }, () => 'open' as const) }))
        for (const max of [74, 128, 290]) {
            const plan = planBuilding(1871, seasons, max)
            expect(plan.height).toBeLessThanOrEqual(max * 1.15)
            expect(plan.width).toBeLessThanOrEqual(max * 0.75)
            expect(plan.at(44, 167)).not.toBeNull()
        }
    })

    it('numarası sezonlar arasında süren dizide yarım kalan bölümü doğru pencerede bulur', () => {
        const p = { seasons: [{ seasonNumber: 21, marks: ['seen', 'open', 'open'], watched: 1, offset: 891 }] } as unknown as SeriesProgress
        expect(nextWindow(p, { season: 21, episode: 894 })).toEqual({ season: 21, index: 2 })
    })
})
