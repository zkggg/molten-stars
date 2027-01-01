/**
 * gameplay/play/levels.js — Molten Stars: 1600°C Iron Fireworks
 * Fifteen Lantern-Festival Nights, Pyrotechnic Techniques, Master Forge Upgrades,
 * Poetic Combo Appraisals & Dashuhua Cultural Heritage Codex.
 */

(function () {
  var IronFlower = (window.IronFlower = window.IronFlower || {});

  IronFlower.TECHNIQUE_CATALOG = [
    {
      id: "iron_shower",
      name: "Meteor Gold Shower",
      shortName: "Meteor Rain",
      minLevel: 1,
      baseHype: 18,
      baseTip: 6,
      iconCell: 0,
      colors: ["#FEF08A", "#F59E0B", "#EA580C", "#DC2626"],
    },
    {
      id: "pear_canopy",
      name: "Thousand-Tree Pear Bloom",
      shortName: "Pear Canopy",
      minLevel: 1,
      baseHype: 52,
      baseTip: 16,
      iconCell: 5,
      colors: ["#FFFBEB", "#FEF08A", "#F59E0B", "#F97316"],
    },
    {
      id: "weeping_willow",
      name: "Starfall Weeping Willow",
      shortName: "Gold Willow",
      minLevel: 1,
      baseHype: 74,
      baseTip: 23,
      iconCell: 3,
      colors: ["#FEF9C3", "#FBBF24", "#EA580C", "#B91C1C"],
    },
    {
      id: "copper_pavilion",
      name: "Verdigris & Cinnabar Crown",
      shortName: "Jade Crown",
      minLevel: 3,
      baseHype: 96,
      baseTip: 30,
      iconCell: 6,
      colors: ["#FDE047", "#34D399", "#38BDF8", "#FB7185"],
    },
    {
      id: "fire_dragon",
      name: "Nine-Dragon Bridge Surge",
      shortName: "Fire Dragon",
      minLevel: 1,
      specialUnlock: true,
      baseHype: 245,
      baseTip: 76,
      iconCell: 1,
      colors: ["#FFFBEB", "#FDE047", "#EA580C", "#E11D48"],
    },
  ];

  IronFlower.RANK_TITLES = [
    { minHype: 0, title: "Wharf Bellows Apprentice" },
    { minHype: 650, title: "Willow-Bat Striker" },
    { minHype: 2600, title: "Riverside Furnace Master" },
    { minHype: 7200, title: "Lord of a Thousand Blooms" },
    { minHype: 18000, title: "Grandmaster of Molten Stars" },
  ];

  IronFlower.COMBO_APPRAISALS = [
    { minCombo: 22, label: "CELESTIAL FORGE SOVEREIGN", short: "Sovereign" },
    { minCombo: 15, label: "STARS LIKE FALLING RAIN", short: "Starfall" },
    { minCombo: 10, label: "A THOUSAND TREES ABLAZE", short: "1,000 Blooms" },
    { minCombo: 6, label: "GOLDEN WILLOW WEAVE", short: "Gold Weave" },
    { minCombo: 3, label: "EMBER AWAKENING", short: "Embers Wake" },
  ];

  IronFlower.HERITAGE_CARDS = [
    {
      id: "crucible",
      chapter: "CODEX I · METALLURGY",
      title: "The 1600°C Folk Crucible",
      subtitle: "Song Dynasty Wharf Craft (c. 960 AD)",
      iconCell: 0,
      body: "Born along river wharves over a millennium ago, Dashuhua blacksmiths smelted scrap pig iron past 1600°C—forging liquid starlight for folk communities who could not afford gunpowder.",
    },
    {
      id: "willow",
      chapter: "CODEX II · KINEMATICS",
      title: "Wet Willow & Steam Shield",
      subtitle: "Leidenfrost Atomization",
      iconCell: 5,
      body: "A soaked willow-wood bat strikes a tossed orb of molten iron. Instant vapor expansion—the Leidenfrost effect—atomizes metal twenty meters skyward before the timber can char.",
    },
    {
      id: "fractal",
      chapter: "CODEX III · THERMODYNAMICS",
      title: "Carbon-Star Micro-Bursts",
      subtitle: "2200K -> 900K Blackbody Cooling",
      iconCell: 4,
      body: "As white-hot iron droplets shear through cold night air, dissolved carbon reacts with oxygen—detonating mid-flight into fractal cross-spiked stars before hissing into the canal.",
    },
    {
      id: "poetry",
      chapter: "CODEX IV · LANTERN NOCTURNE",
      title: "Stars Like Falling Rain",
      subtitle: "Xin Qiji · Lantern Festival Verse",
      iconCell: 7,
      body: "\"The east wind sets a thousand trees ablaze overnight, and blows down stars like rain.\" — Immortalized in 12th-century verse, reflected beneath three hollow stone arches.",
    },
  ];

  IronFlower.LEVELS = [
    { id: 1, watchTag: "Night I", title: "Kindling the Crucible", duration: 55, targetHype: 380, clearBounty: 115, skyLanterns: 2, riverLanterns: 2, lanternSpeed: 22 },
    { id: 2, watchTag: "Night II", title: "First Glow on Three Arches", duration: 55, targetHype: 720, clearBounty: 155, skyLanterns: 2, riverLanterns: 2, lanternSpeed: 26 },
    { id: 3, watchTag: "Night III", title: "Opera Pavilion Overture", duration: 58, targetHype: 1180, clearBounty: 200, skyLanterns: 3, riverLanterns: 2, lanternSpeed: 30 },
    { id: 4, watchTag: "Night IV", title: "Starlight on Painted Boats", duration: 58, targetHype: 1760, clearBounty: 250, skyLanterns: 3, riverLanterns: 2, lanternSpeed: 34 },
    { id: 5, watchTag: "Night V", title: "Boughs of Liquid Fire", duration: 60, targetHype: 2460, clearBounty: 310, skyLanterns: 3, riverLanterns: 2, lanternSpeed: 38 },
    { id: 6, watchTag: "Night VI", title: "Gilded Canal Mirrors", duration: 60, targetHype: 3300, clearBounty: 375, skyLanterns: 3, riverLanterns: 3, lanternSpeed: 42 },
    { id: 7, watchTag: "Night VII", title: "Willows of the Milky Way", duration: 62, targetHype: 4300, clearBounty: 455, skyLanterns: 3, riverLanterns: 3, lanternSpeed: 46 },
    { id: 8, watchTag: "Night VIII", title: "Ten-Mile Ember Canopy", duration: 62, targetHype: 5500, clearBounty: 540, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 50 },
    { id: 9, watchTag: "Night IX", title: "Shattered Moon on Ripples", duration: 65, targetHype: 6900, clearBounty: 635, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 54 },
    { id: 10, watchTag: "Night X", title: "Verdigris & Cinnabar Mist", duration: 65, targetHype: 8550, clearBounty: 745, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 58 },
    { id: 11, watchTag: "Night XI", title: "Crimson Dragon Through Stone", duration: 68, targetHype: 10500, clearBounty: 880, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 62 },
    { id: 12, watchTag: "Night XII", title: "Ten Thousand Golden Lotuses", duration: 68, targetHype: 12900, clearBounty: 1030, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 66 },
    { id: 13, watchTag: "Night XIII", title: "Celestial River Unbound", duration: 70, targetHype: 15700, clearBounty: 1200, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 70 },
    { id: 14, watchTag: "Night XIV", title: "East Wind Aflame", duration: 72, targetHype: 19000, clearBounty: 1420, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 74 },
    { id: 15, watchTag: "Finale XV", title: "Stars Like Falling Rain", duration: 75, targetHype: 22800, clearBounty: 1768, skyLanterns: 4, riverLanterns: 3, lanternSpeed: 78 },
  ];

  IronFlower.UPGRADE_DEFS = {
    bat: {
      key: "batLv",
      title: "Century Willow Bat",
      iconCell: 5,
      maxLevel: 5,
      baseCost: 90,
      costStep: 115,
      desc: function (lv) {
        var trees = Math.min(4, 1 + Math.floor(lv * 0.75));
        var chargePct = Math.round(100 + (lv - 1) * 22);
        return "Strikes " + trees + (trees === 1 ? " orb" : " orbs") + " · Charge speed " + chargePct + "%";
      },
    },
    furnace: {
      key: "furnaceLv",
      title: "White-Hot Pig-Iron Core",
      iconCell: 0,
      maxLevel: 5,
      baseCost: 105,
      costStep: 130,
      desc: function (lv) {
        var deg = 1520 + (lv - 1) * 45;
        var hypePct = Math.round(100 + (lv - 1) * 28);
        return "Crucible " + deg + "°C · Canopy fervor " + hypePct + "%";
      },
    },
    bellows: {
      key: "bellowsLv",
      title: "Twin-Wing Bronze Bellows",
      iconCell: 6,
      maxLevel: 5,
      baseCost: 85,
      costStep: 110,
      desc: function (lv) {
        var cap = 24 + (lv - 1) * 10;
        var meltS = (0.92 / (1 + (lv - 1) * 0.22)).toFixed(2);
        return "Capacity " + cap + " ladles · Smelt " + meltS + "s";
      },
    },
    audience: {
      key: "audienceLv",
      title: "Pavilion & Boat Patrons",
      iconCell: 2,
      maxLevel: 5,
      baseCost: 120,
      costStep: 145,
      desc: function (lv) {
        var bonus = Math.round((lv - 1) * 25);
        var crit = Math.round(18 + (lv - 1) * 9);
        return "Patron silver +" + bonus + "% · Grand tip " + crit + "%";
      },
    },
  };

  IronFlower.getLevelConfig = function (levelId) {
    var idx = Math.max(0, Math.min(IronFlower.LEVELS.length - 1, (levelId || 1) - 1));
    return IronFlower.LEVELS[idx];
  };

  IronFlower.getRankTitle = function (lifetimeHype) {
    var cur = IronFlower.RANK_TITLES[0].title;
    for (var i = 0; i < IronFlower.RANK_TITLES.length; i++) {
      if (lifetimeHype >= IronFlower.RANK_TITLES[i].minHype) {
        cur = IronFlower.RANK_TITLES[i].title;
      }
    }
    return cur;
  };

  IronFlower.getComboAppraisal = function (combo) {
    var list = IronFlower.COMBO_APPRAISALS;
    for (var i = 0; i < list.length; i++) {
      if (combo >= list[i].minCombo) return list[i];
    }
    return null;
  };
})();
