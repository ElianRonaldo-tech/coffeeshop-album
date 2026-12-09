// Photos de plats libres de droits (licence Unsplash : https://unsplash.com/license), par type de plat.
// Servent d'illustration quand un resto n'a pas de photo, et pour les repas de démo.
import { kindOf } from "@/components/Art";

const IDS: Record<string, string[]> = {
  burger: ["1568901346375-23c9450c58cd", "1586190848861-99aa4a171e90", "1610440042657-612c34d95e9f", "1607013251379-e6eecfffe234", "1757834787931-ddd70f3379a5", "1767065703793-7012f5fced19"],
  pizza: ["1513104890138-7c749659a591", "1565299624946-b28f40a0ae38", "1604382354936-07c5d9983bd3", "1593504049359-74330189a345"],
  kebab: ["1699728088614-7d1d4277414b", "1603360946369-dc9bb6258143", "1778168199427-4e839943d20f", "1633321702518-7feccafb94d5"],
  taco: ["1599974579688-8dbdd335c77f", "1565299585323-38d6b0865b47", "1768716575089-7ba787da9afb"],
  fries: ["1630384060421-cb20d0e0649d", "1518013431117-eb1465fa5752", "1598679253544-2c97992403ea"],
  chicken: ["1569058242253-92a9c755a0ec", "1764018292116-003fd7d1a0ba", "1766589221606-08bc21fa1acd", "1562967916-eb82221dfb92"],
  sandwich: ["1553909489-cd47e0907980", "1528735602780-2552fd46c7af", "1539252554453-80ab65ce3586", "1655279562015-047c3da9a271"],
  bowl: ["1768326119231-bf064c1b8fdf", "1546069901-ba9599a7e63c", "1597958792579-bd3517df6399", "1759922222212-3657d43bd5b5"],
  dessert: ["1551024601-bec78aea704b", "1563805042-7684c019e1cb", "1563729784474-d77dbb933a9e", "1606890737304-57a1ca8a5b62"],
  bread: ["1623334044303-241021148842", "1691480162735-9b91238080f6", "1599940778173-e276d4acb2bb"],
  drink: ["1572490122747-3968b75cc699", "1553787499-6f9133860278", "1579954115545-a95591f28bfc"],
  plate: ["1414235077428-338989a2e8c0", "1657053460900-3a12f32b592f", "1568376794508-ae52c6ab3929", "1555939594-58d7cb561ad1"],
};
export const unsplash = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${Math.round(w * 0.75)}&q=70`;

/** Une photo d'illustration stable pour une catégorie (même resto = même photo). */
export function illustrationFor(category: string, seed = "", w = 900) {
  const list = IDS[kindOf(category)] ?? IDS.plate;
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return unsplash(list[Math.abs(h) % list.length], w);
}
