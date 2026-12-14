// API adapter: set baseUrl to a WitcherAPI endpoint when available.
// It deliberately falls back to local example data instead of failing the UI.
window.CodexApi = (() => {
  const config = {
    baseUrl: window.CodexConfig?.apiBaseUrl || "",
    timeoutMs: 1800
  };

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function postJson(url, payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function normalizeMonster(monster, index, localByName) {
    // Supports both WitcherAPI PascalCase fields and a future camelCase API.
    const name = monster.Name ?? monster.name ?? `Monster ${index + 1}`;
    const category = monster.Class ?? monster.class ?? monster.category ?? "Unknown";
    const description = monster.Description ?? monster.description ?? "";
    const occurrence = monster.Occurrence ?? monster.occurrence ?? "";
    const vulnerableText = monster.VulnerableTo ?? monster.vulnerableTo ?? monster.vulnerabilities ?? "";
    const imageUrl = monster.ImageUrl ?? monster.imageUrl ?? monster.image ?? "";
    const localImageNames = {
      griffin: "griffin",
      leshen: "leshen",
      werewolf: "werewolf",
      nekker: "nekker",
      fiend: "fiend",
      bruxa: "bruxa",
      drowner: "drowner",
      ghoul: "ghoul"
    };
    const nameKey = String(name).toLowerCase().replace(/\s+/g, "-");
    const localImage = localImageNames[String(name).toLowerCase()] ||
      localImageNames[nameKey];
    const local = localByName.get(String(name).toLowerCase().replace(/[^a-z0-9]/g, ""));
    const normalizedVulnerabilities = Array.isArray(vulnerableText)
      ? vulnerableText
      : String(vulnerableText).split(/[,;]/).map((item) => item.trim()).filter(Boolean);

    return {
      id: local?.id || String(monster.Id ?? monster.id ?? name).toLowerCase().replace(/[^a-z0-9]+/gi, "-"),
      name: local?.name || { pl: name, en: name },
      category: local?.category || { pl: category, en: category },
      description: local?.description || { pl: description, en: description },
      occurrence: local?.occurrence || { pl: occurrence, en: occurrence },
      vulnerabilities: local?.vulnerabilities || { pl: normalizedVulnerabilities, en: normalizedVulnerabilities },
      image: imageUrl || local?.image || (localImage ? `assets/images/monsters/${localImage}.png` : "")
    };
  }

  function normalizeArmor(armor, localByName) {
    const armorImages = {
      "temerian armor": "Temerian armor.png",
      "griffin armor": "Legendary Griffin armor.png",
      "feline armor": "Enhanced Feline armor.png",
      "ursine armor": "Enhanced legendary Ursine armor.png"
    };
    const name = armor.Name ?? armor.name ?? "Armor";
    const imageName = armorImages[String(name).toLowerCase()];
    const local = localByName.get(String(name).toLowerCase().replace(/[^a-z0-9]/g, ""));
    const category = armor.Category ?? armor.category ?? "Armor";
    const type = armor.Type ?? armor.type ?? "Armor";
    const protection = armor.Protection ?? armor.protection ?? "";
    const effects = armor.Effects ?? armor.effects ?? "";
    return {
      id: `armor-${armor.Id ?? armor.id}`,
      name: local?.name || { pl: name, en: name, pt: name },
      category: local?.category || { pl: category, en: category, pt: category },
      type: local?.type || { pl: type, en: type, pt: type },
      damage: local?.damage || { pl: protection, en: protection, pt: protection },
      effects: local?.effects || { pl: effects, en: effects, pt: effects },
      weight: armor.Weight ?? armor.weight,
      price: armor.Price ?? armor.price,
      kind: "armor",
      image: armor.ImageUrl || local?.image || (imageName ? `assets/images/equipment/${imageName}` : "")
    };
  }

  function normalizeWeapon(weapon, localByName) {
    const weaponImages = {
      aerondight: "aerondight.png",
      "mastercrafted silver sword": "mastercrafted_silver_sword.png",
      "feline steel sword": "grandmaster_feline_steel_sword.png",
      "geralt's crossbow": "crossbow_geralt.png"
    };
    const name = weapon.Name ?? weapon.name ?? "Weapon";
    const imageName = weaponImages[String(name).toLowerCase()];
    const local = localByName.get(String(name).toLowerCase().replace(/[^a-z0-9]/g, ""));
    const category = weapon.Category ?? weapon.category ?? "Weapon";
    const type = weapon.Type ?? weapon.type ?? "Weapon";
    const damage = weapon.Damage ?? weapon.damage ?? "";
    const effects = weapon.Effects ?? weapon.effects ?? "";
    return {
      id: `weapon-${weapon.Id ?? weapon.id}`,
      name: local?.name || { pl: name, en: name, pt: name },
      category: local?.category || { pl: category, en: category, pt: category },
      type: local?.type || { pl: type, en: type, pt: type },
      damage: local?.damage || { pl: damage, en: damage, pt: damage },
      effects: local?.effects || { pl: effects, en: effects, pt: effects },
      weight: weapon.Weight ?? weapon.weight,
      price: weapon.Price ?? weapon.price,
      kind: "weapon",
      image: weapon.ImageUrl || local?.image || (imageName ? `assets/images/equipment/${imageName}` : "")
    };
  }

  async function getMonsters() {
    const localUrl = "data/monsters.json";
    try {
      if (config.baseUrl) {
        const remote = await fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Monster`);
        const codexEntries = await fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/Monsters`)
          .catch((error) => {
            console.info("Codex monster entries unavailable.", error.message);
            return [];
          });
        if ((Array.isArray(remote) && remote.length) || (Array.isArray(codexEntries) && codexEntries.length)) {
          const local = await fetchJson(localUrl);
          const localByName = new Map();
          local.forEach((monster) => {
            const englishName = monster.name?.en || monster.id;
            localByName.set(String(englishName).toLowerCase().replace(/[^a-z0-9]/g, ""), monster);
          });
          return {
            monsters: [
              ...(Array.isArray(remote) ? remote.map((monster, index) => normalizeMonster(monster, index, localByName)) : []),
              ...(Array.isArray(codexEntries) ? codexEntries : [])
            ],
            isFallback: false
          };
        }
      }
    } catch (error) {
      console.info("WitcherAPI unavailable; using local monster data.", error.message);
    }
    const local = await fetchJson(localUrl);
    return { monsters: local, isFallback: true };
  }

  async function getAlchemy() {
    const local = await fetchJson("data/alchemy.json");
    return { items: local, isFallback: true };
  }

  async function getAtlas() {
    const localUrl = "data/atlas.json";
    try {
      if (config.baseUrl) {
        const entries = await fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/Atlas`);
        return { entries, isFallback: false };
      }
    } catch (error) {
      console.info("WitcherAPI unavailable; using local atlas entries.", error.message);
    }
    return { entries: await fetchJson(localUrl), isFallback: true };
  }

  async function getCharacters() {
    const localUrl = "data/characters.json";
    try {
      if (config.baseUrl) {
        const entries = await fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/Characters`);
        return { entries, isFallback: false };
      }
    } catch (error) {
      console.info("WitcherAPI unavailable; using local character entries.", error.message);
    }
    return { entries: await fetchJson(localUrl), isFallback: true };
  }

  async function getEquipment() {
    const localUrl = "data/equipment.json";
    try {
      if (config.baseUrl) {
        const [armors, weapons, codexArmors] = await Promise.all([
          fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Armor`),
          fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Weapon`),
          fetchJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/Armors`)
            .catch((error) => {
              console.info("Codex armor entries unavailable.", error.message);
              return [];
            })
        ]);
        const local = await fetchJson(localUrl);
        const localByName = new Map();
        local.forEach((item) => {
          const englishName = item.name?.en || item.id;
          localByName.set(String(englishName).toLowerCase().replace(/[^a-z0-9]/g, ""), item);
        });
        const remote = [
          ...(Array.isArray(armors) ? armors.map((armor) => normalizeArmor(armor, localByName)) : []),
          ...(Array.isArray(weapons) ? weapons.map((weapon) => normalizeWeapon(weapon, localByName)) : []),
          ...(Array.isArray(codexArmors) ? codexArmors : [])
        ];
        if (remote.length) return { items: remote, isFallback: false };
      }
    } catch (error) {
      console.info("WitcherAPI unavailable; using local equipment data.", error.message);
    }
    const local = await fetchJson(localUrl);
    return { items: local, isFallback: true };
  }

  function setBaseUrl(url) {
    config.baseUrl = (url || "").trim();
  }

  async function createEntry(kind, payload) {
    const routes = {
      monster: "Monsters",
      armor: "Armors",
      atlas: "Atlas",
      character: "Characters"
    };
    const route = routes[kind];
    if (!route) {
      throw new Error("Unsupported catalog entry kind.");
    }
    if (!config.baseUrl) {
      throw new Error("Set the WitcherAPI URL before adding entries.");
    }
    return postJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/${route}`, payload);
  }

  async function translate(text, targetLanguage) {
    if (!config.baseUrl) throw new Error("Set the WitcherAPI URL before translating.");
    return postJson(`${config.baseUrl.replace(/\/$/, "")}/Codex/Translate`, {
      text,
      targetLanguage
    });
  }

  return {
    getMonsters,
    getAlchemy,
    getEquipment,
    getAtlas,
    getCharacters,
    createEntry,
    translate,
    setBaseUrl
  };
})();
