// Original Gachify parsing, import validation and pity calculations. No UI code.
const scope = {};
(function (scope) {
  const games = {
      genshin: {
        name: "Genshin Impact",
        ar: "جينشن إمباكت",
        banners: {
          301: "الشخصيات المحدودة",
          302: "الأسلحة",
          200: "البانر الدائم",
          100: "المبتدئين",
          500: "الذكريات"
        }
      },
      hsr: {
        name: "Honkai: Star Rail",
        ar: "هونكاي: ستار ريل",
        banners: {
          11: "الشخصيات المحدودة",
          12: "مخاريط الضوء",
          2: "البانر الدائم",
          1: "المبتدئين",
          21: "الشخصيات — بانر خاص",
          22: "مخاريط الضوء — بانر خاص"
        }
      },
      zzz: {
        name: "Zenless Zone Zero",
        ar: "زينلس زون زيرو",
        banners: {
          20011: "العملاء المحدودون",
          20012: "محركات W",
          1e3: "البانر الدائم",
          2e3: "البانبو"
        }
      },
      wuwa: {
        name: "Wuthering Waves",
        ar: "ويذرنق ويفز",
        banners: {
          1: "الشخصيات المحدودة",
          2: "الأسلحة المحدودة",
          3: "الشخصيات الدائمة",
          4: "الأسلحة الدائمة",
          5: "المبتدئين",
          6: "اختيار المبتدئين",
          8: "رحلة جديدة — شخصيات",
          9: "رحلة جديدة — أسلحة",
          10: "التعاون — شخصيات",
          11: "التعاون — أسلحة",
          12: "الصدى — شخصيات",
          13: "الصدى — أسلحة"
        }
      }
    },
    fail = m => {
      throw new Error(m);
    },
    text = (v, max = 160) => String(v ?? "").trim().slice(0, max);
  function banner(game, v) {
    const b = text(v, 30);
    return "genshin" === game && "400" === b ? "301" : "zzz" === game && {
      1: "1000",
      2: "20011",
      3: "20012",
      5: "2000"
    }[b] || b;
  }
  function account(raw, game, fallbackUid) {
    var v;
    game = {
      hk4e: "genshin",
      hkrpg: "hsr",
      nap: "zzz",
      wuthering: "wuwa"
    }[v = game] || v, Object.hasOwn(games, game) || fail("اللعبة غير معروفة في الملف.");
    const uid = text(raw.uid ?? fallbackUid, 32);
    /^[\w-]{1,32}$/.test(uid) || fail("رقم الحساب UID مفقود أو غير صالح."), Array.isArray(raw.list) || fail("قائمة السحبات غير موجودة."), raw.list.length > 2e4 && fail("الحد الأقصى 20 ألف سحبة في الملف.");
    const list = raw.list.map(r => function (raw2, game2) {
        raw2 && "object" == typeof raw2 || fail("يوجد سجل غير صالح داخل الملف.");
        const id = text(raw2.id ?? raw2.recordId, 64),
          name = text(raw2.name ?? raw2.item_name),
          time = text(raw2.time, 32),
          rank = void 0 !== raw2.rank ? Number(raw2.rank) : Number(raw2.rank_type ?? raw2.qualityLevel) + ("zzz" === game2 ? 1 : 0),
          b = banner(game2, raw2.banner ?? raw2.uigf_gacha_type ?? raw2.op_gacha_type ?? raw2.real_gacha_type ?? raw2.gacha_type ?? raw2.cardPoolType);
        return "number" != typeof raw2.id || Number.isSafeInteger(raw2.id) || fail("معرّفات السحبات فقدت دقتها. صدّر الملف بصيغة تحفظ ID كنص."), id && name && /^\d{1,8}$/.test(b) && [3, 4, 5].includes(rank) && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(time) || fail("بعض السحبات ينقصها ID أو الاسم أو التاريخ أو الندرة أو نوع البانر. استخدم ملفًا كاملًا."), 1 !== Number(raw2.count ?? 1) && fail("الملف يحتوي سجلات مجمّعة؛ يلزم سجل مستقل لكل سحبة."), {
          id,
          name,
          time: time.replace("T", " "),
          rank,
          banner: b
        };
      }(r, game)),
      manual = {};
    for (const [b, m] of Object.entries(raw.manual || {})) m && Number.isInteger(m.pity) && m.pity >= 0 && m.pity <= 9999 && (manual[banner(game, b)] = {
      pity: m.pity,
      guarantee: ["yes", "no", "unknown"].includes(m.guarantee) ? m.guarantee : "unknown",
      guaranteeSource: "manual" === m.guaranteeSource ? "manual" : "auto"
    });
    return {
      key: game + ":" + uid,
      game,
      uid,
      list,
      manual
    };
  }
  function sort(list) {
    return [...list].sort((a, b) => a.time.localeCompare(b.time) || /^\d+$/.test(a.id) && /^\d+$/.test(b.id) && a.id.length - b.id.length || a.id.localeCompare(b.id));
  }
  const api = {
    games,
    banner,
    parse: function (input, selectedGame = "genshin", uid = "") {
      input && "object" == typeof input || fail("صيغة الملف غير صحيحة.");
      let result = [];
      if ("gachify-wishes" === input.format && 1 === input.version && Array.isArray(input.accounts)) result = input.accounts.map(a => account(a, a.game));else if (["hk4e", "hkrpg", "nap"].some(k => Array.isArray(input[k]))) for (const k of ["hk4e", "hkrpg", "nap"]) for (const a of input[k] || []) result.push(account(a, k));else Array.isArray(input.list) ? result = [account(input, input.game || selectedGame, input.info?.uid ?? uid)] : Array.isArray(input) ? result = [account({
        uid,
        list: input
      }, selectedGame)] : fail("ملف غير مدعوم. استخدم JSON من UIGF / SRGF أو نسخة Gachify الاحتياطية.");
      return result.length || fail("الملف لا يحتوي حسابات."), result.reduce((n, a) => n + a.list.length, 0) > 2e4 && fail("الحد الأقصى 20 ألف سحبة في الملف."), result;
    },
    merge: function (existing, incoming) {
      const map = new Map(existing.map(a => [a.key, {
        ...a,
        list: [...a.list],
        manual: {
          ...a.manual
        }
      }]));
      let added = 0,
        duplicates = 0;
      for (const a of incoming) {
        let target = map.get(a.key);
        target || (target = {
          ...a,
          list: [],
          manual: {}
        }, map.set(a.key, target));
        const ids = new Map(target.list.map(r => [r.id, r]));
        for (const r of a.list) if (ids.has(r.id)) {
          const old = ids.get(r.id);
          old.banner === r.banner && old.rank === r.rank && old.time === r.time || fail("تعارض في سجل بنفس ID. لم يتم تعديل بياناتك."), duplicates++;
        } else ids.set(r.id, r), added++;
        target.list = sort([...ids.values()]), target.manual = {
          ...target.manual,
          ...a.manual
        };
      }
      const accounts = [...map.values()];
      return accounts.reduce((n, a) => n + a.list.length, 0) > 2e4 && fail("وصلت إلى حد 20 ألف سحبة. صدّر نسخة احتياطية قبل إدارة السجلات."), {
        accounts,
        added,
        duplicates
      };
    },
    stats: function (list) {
      list = sort(list);
      const counts = {
          3: 0,
          4: 0,
          5: 0
        },
        intervals = [],
        drops = [],
        months = /* @__PURE__ */new Map(),
        items = /* @__PURE__ */new Map();
      let last5 = -1,
        last4 = -1;
      return list.forEach((r, i) => {
        counts[r.rank]++;
        const month = r.time.slice(0, 7);
        months.set(month, (months.get(month) || 0) + 1);
        const key = r.rank + ":" + r.name,
          item = items.get(key) || {
            name: r.name,
            rank: r.rank,
            count: 0
          };
        if (item.count++, items.set(key, item), r.rank >= 4 && (last4 = i), 5 === r.rank) {
          const interval = last5 < 0 ? null : i - last5;
          null !== interval && intervals.push(interval), drops.push({
            ...r,
            interval,
            observed: interval ?? i + 1
          }), last5 = i;
        }
      }), {
        total: list.length,
        counts,
        pity: list.length - 1 - last5,
        pityKnown: last5 >= 0,
        pity4: list.length - 1 - last4,
        pity4Known: last4 >= 0,
        average: intervals.length ? intervals.reduce((a, b) => a + b, 0) / intervals.length : null,
        best: intervals.length ? Math.min(...intervals) : null,
        worst: intervals.length ? Math.max(...intervals) : null,
        intervals,
        drops: drops.reverse(),
        months: [...months].map(([month, count]) => ({
          month,
          count
        })),
        items: [...items.values()].sort((a, b) => b.rank - a.rank || b.count - a.count),
        first: list[0]?.time,
        last: list.at(-1)?.time
      };
    },
    sort
  };
  scope.GachifyPityData = api;
})(scope);
export const pityData = scope.GachifyPityData;
(function (scope) {
  const configs = {
    genshin: {
      source: "Paimon.moe",
      guide: "https://paimon.moe/wish/import",
      history: "Wish History",
      pools: ["100", "200", "301", "400", "302", "500"],
      biz: "hk4e_global",
      script: "https://gist.githubusercontent.com/MadeBaruna/1d75c1d37d19eca71591ec8a31178235/raw/0a2901697f0f1dd9899971c68c03243e240f22fb/getlink.ps1",
      args: " global",
      hosts: ["public-operation-hk4e-sg.hoyoverse.com", "webstatic-sea.hoyoverse.com", "webstatic-sea.mihoyo.com", "hk4e-api-os.hoyoverse.com"]
    },
    hsr: {
      source: "Star Rail Station",
      guide: "https://starrailstation.com/en/warp#import",
      history: "Warp Records",
      pools: ["1", "2", "11", "12", "21", "22"],
      biz: "hkrpg_global",
      script: "https://gist.githubusercontent.com/Star-Rail-Station/2512df54c4f35d399cc9abbde665e8f0/raw/d5d3d8f5ce60883da1d454b60ba5b3c21a44334f/get_warp_link_os.ps1",
      hosts: ["public-operation-hkrpg-sg.hoyoverse.com", "api-os-takumi.mihoyo.com", "webstatic-sea.hoyoverse.com", "webstatic-sea.mihoyo.com"]
    },
    zzz: {
      source: "rng.moe",
      guide: "https://zzz.rng.moe/en/tracker/import",
      history: "Signal Search Records",
      pools: ["1", "2", "3", "5"],
      biz: "nap_global",
      script: "https://gist.githubusercontent.com/Star-Rail-Station/2147c886045beec7cefc301508bd83d3/raw/d0f2ad962539e52ed56bdcf6972943e9cae6d182/get_signal_link_os.ps1",
      hosts: ["api-os-takumi.mihoyo.com", "public-operation-nap-sg.hoyoverse.com", "webstatic-sea.hoyoverse.com", "webstatic-sea.mihoyo.com"]
    },
    wuwa: {
      source: "WuWa Tracker",
      guide: "https://wuwatracker.com/import",
      history: "Convene History",
      pools: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13"],
      script: "https://raw.githubusercontent.com/wuwatracker/wuwatracker/747a48b1b994baa9c372a4fb933ea7588428bd4b/import.ps1",
      hosts: ["aki-gm-resources-oversea.aki-game.net", "aki-gm-resources-oversea.aki-game.com", "aki-gm-resources.aki-game.net", "aki-gm-resources.aki-game.com"]
    }
  };
  function validate(game, value) {
    if (!configs[game]) throw Error("اختر اللعبة أولًا.");
    if (!value || value.length > 12e3) throw Error("الصق رابط سجل السحبات كاملًا.");
    let u;
    try {
      u = new URL(value.trim());
    } catch (e) {
      throw Error("الرابط غير صالح. الصق الرابط الذي نسخته أداة اللعبة.");
    }
    if ("https:" !== u.protocol || u.username || u.password || u.port && !["443"].includes(u.port) || !configs[game].hosts.includes(u.hostname)) throw Error("هذا الرابط ليس من خدمة سجل اللعبة المختارة. تأكد من اختيار اللعبة الصحيحة.");
    const p = new URLSearchParams(u.search),
      hash = u.hash.indexOf("?");
    if (hash >= 0) for (const [k, v] of new URLSearchParams(u.hash.slice(hash + 1))) p.has(k) || p.set(k, v);
    if ("wuwa" === game) {
      for (const k of ["player_id", "record_id", "svr_id", "resources_id"]) if (!p.get(k)) throw Error("رابط ويذرنق ناقص. انسخ رابط Convene History كاملًا.");
    } else {
      if (!p.get("authkey")) throw Error("الرابط لا يحتوي مفتاح سجل السحبات. أعد فتح سجل اللعبة واستخرج رابطًا جديدًا.");
      if (p.get("game_biz") && p.get("game_biz") !== configs[game].biz) throw Error("الرابط يخص لعبة أخرى أو النسخة الصينية. اختر رابط النسخة العالمية للعبة المحددة.");
    }
    return u.href;
  }
  const pause = (ms, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new DOMException("Cancelled", "AbortError"));
      const t = setTimeout(() => {
          signal?.removeEventListener("abort", cancel), resolve();
        }, ms),
        cancel = () => {
          clearTimeout(t), signal?.removeEventListener("abort", cancel), reject(new DOMException("Cancelled", "AbortError"));
        };
      signal?.addEventListener("abort", cancel, {
        once: true
      });
    }),
    api = {
      configs,
      command: function (game) {
        const c = configs[game];
        return `# ${c.source} — تحميل وتشغيل أداة استخراج رابط السجل
& ([scriptblock]::Create((Invoke-WebRequest -UseBasicParsing '${c.script}').Content))${c.args || ""}`;
      },
      validate,
      collect: async function (game, value, {
        endpoint = "https://api.gachify.sa/pity-import.php",
        signal,
        onProgress = () => {},
        fetchImpl = fetch,
        delay = 1100
      } = {}) {
        const url = validate(game, value),
          list = [];
        let uid = "",
          calls = 0;
        const seen = /* @__PURE__ */new Map();
        for (let bi = 0; bi < configs[game].pools.length; bi++) {
          const banner = configs[game].pools[bi];
          let cursor = "0";
          const cursors = /* @__PURE__ */new Set();
          for (let page = 1; page <= 1e3; page++) {
            if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
            calls++ && (await pause(delay, signal)), onProgress({
              banner,
              banners: configs[game].pools.length,
              index: bi + 1,
              count: list.length,
              page
            });
            const timeout = new AbortController(),
              abort = () => timeout.abort();
            signal?.addEventListener("abort", abort, {
              once: true
            });
            const timer = setTimeout(() => timeout.abort(), 3e4);
            let res, data;
            try {
              res = await fetchImpl(endpoint, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  game,
                  url,
                  banner,
                  page,
                  cursor
                }),
                credentials: "omit",
                cache: "no-store",
                referrerPolicy: "no-referrer",
                signal: timeout.signal
              });
            } catch (e) {
              if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
              throw Error("تعذر الاتصال بخدمة الاستيراد. حاول لاحقًا؛ بياناتك السابقة محفوظة.");
            } finally {
              clearTimeout(timer), signal?.removeEventListener("abort", abort);
            }
            if (404 === res.status) throw Error("خدمة الاستيراد لم تُفعّل بعد. استخدم استيراد JSON مؤقتًا أو تواصل معنا.");
            try {
              data = await res.json();
            } catch (e) {
              throw Error("خدمة الاستيراد لم ترجع بيانات صالحة. حاول لاحقًا.");
            }
            if (!res.ok || !data.ok) throw Error(data.error || "تعذر استيراد السجل. افتح سجل اللعبة واستخرج رابطًا جديدًا.");
            if (!Array.isArray(data.list) || data.list.length > 2e4 || "string" != typeof data.uid) throw Error("رد غير صالح من خدمة الاستيراد.");
            if (data.uid) {
              if (uid && uid !== data.uid) throw Error("تغير الحساب أثناء الاستيراد. أعد استخراج الرابط.");
              uid = data.uid;
            }
            for (const r of data.list) {
              if (!r || !r.id) throw Error("سجل غير مكتمل من خدمة اللعبة.");
              const key = String(r.id),
                old = seen.get(key),
                b = x => "genshin" === game && "400" === String(x) ? "301" : String(x);
              if (old && (old.time !== r.time || old.rank !== r.rank || b(old.banner) !== b(r.banner))) throw Error("تعارض في سجل السحبات؛ لم نحفظ الاستيراد.");
              if (old || (seen.set(key, r), list.push(r)), list.length > 2e4) throw Error("الحد الأقصى 20 ألف سحبة.");
            }
            if (true === data.done) break;
            if (1e3 === page) throw Error("تجاوز السجل الحد المدعوم. استخدم ملف JSON.");
            const next = String(data.cursor || "");
            if (!next || next === cursor || cursors.has(next)) throw Error("توقف تقدم السجل؛ لم نحفظ استيرادًا ناقصًا.");
            cursors.add(next), cursor = next;
          }
        }
        if (!uid) throw Error("لم نجد سحبات في هذا الرابط. تأكد من الحساب وافتح سجل اللعبة مجددًا.");
        return {
          game,
          uid,
          list
        };
      }
    };
  scope.GachifyPityImport = api;
})(scope);
export const pityImport = scope.GachifyPityImport;
(scope => {
  const standard = {
      genshin: {
        characters: ["Diluc", "Jean", "Mona", "Keqing", "Qiqi", "Tighnari", "Dehya", "Yumemizuki Mizuki", "Mizuki"],
        weapons: ["Amos’ Bow", "Amos' Bow", "Skyward Harp", "Skyward Blade", "Skyward Pride", "Skyward Spine", "Skyward Atlas", "Aquila Favonia", "Wolf’s Gravestone", "Wolf's Gravestone", "Primordial Jade Winged-Spear", "Lost Prayer to the Sacred Winds"]
      },
      hsr: {
        characters: ["Himeko", "Welt", "Bronya", "Gepard", "Clara", "Yanqing", "Bailu"],
        weapons: ["Night on the Milky Way", "In the Name of the World", "But the Battle Isn’t Over", "But the Battle Isn't Over", "Moment of Victory", "Something Irreplaceable", "Sleep Like the Dead", "Time Waits for No One"]
      },
      zzz: {
        characters: ["Grace", "Grace Howard", "Koleda", "Koleda Belobog", "Lycaon", "Von Lycaon", "Soldier 11", "Rina", "Alexandrina Sebastiane", "Nekomata", "Nekomiya Mana"],
        weapons: ["The Brimstone", "Steel Cushion", "Hellfire Gears", "The Restrained", "Weeping Cradle", "Fusion Compiler"]
      },
      wuwa: {
        characters: ["Verina", "Encore", "Calcharo", "Lingyang", "Jianxin"],
        weapons: ["Emerald of Genesis", "Lustrous Razor", "Static Mist", "Abyss Surges", "Cosmic Ripples"]
      }
    },
    known = {
      genshin: ["Aino", "Albedo", "Alhaitham", "Amber", "Arataki Itto", "Arlecchino", "Baizhu", "Barbara", "Beidou", "Bennett", "Candace", "Charlotte", "Chasca", "Chevreuse", "Chiori", "Chongyun", "Citlali", "Clorinde", "Collei", "Cyno", "Dahlia", "Dehya", "Diluc", "Diona", "Dori", "Durin", "Emilie", "Escoffier", "Eula", "Faruzan", "Fischl", "Flins", "Freminet", "Furina", "Gaming", "Ganyu", "Gorou", "Hu Tao", "Iansan", "Ifa", "Ineffa", "Jahoda", "Jean", "Kachina", "Kaedehara Kazuha", "Kaeya", "Kamisato Ayaka", "Kamisato Ayato", "Kaveh", "Keqing", "Kinich", "Kirara", "Klee", "Kujou Sara", "Kuki Shinobu", "Lan Yan", "Lauma", "Layla", "Lisa", "Lynette", "Lyney", "Mavuika Nightsoul's Blessing", "Mavuika", "Mika", "Mona", "Mualani", "Nahida", "Navia", "Nefer", "Neuvillette", "Nilou", "Ningguang", "Noelle", "Ororon", "Qiqi", "Raiden Shogun", "Razor", "Rosaria", "Sangonomiya Kokomi", "Sayu", "Sethos", "Shenhe", "Shikanoin Heizou", "Sigewinne", "Skirk Seven-Phase Flash", "Skirk", "Sucrose", "Tartaglia", "Thoma", "Tighnari", "Varesa", "Venti", "Wanderer", "Wriothesley", "Xiangling", "Xianyun", "Xiao", "Xilonen", "Xingqiu", "Xinyan", "Yae Miko", "Yanfei", "Yaoyao", "Yelan", "Yoimiya", "Yumemizuki Mizuki", "Yun Jin", "Zhongli", "Kamisato Ayaka", "Jean", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Traveler", "Diluc", "Venti", "Xiao", "Klee", "Zhongli", "Tartaglia", "Qiqi", "Ganyu", "Albedo", "Mona", "Keqing", "Hu Tao", "Kaedehara Kazuha", "Yoimiya", "Eula", "Raiden Shogun", "Sangonomiya Kokomi", "Arataki Itto", "Yae Miko", "Yelan", "Shenhe", "Kamisato Ayato", "Tighnari", "Nilou", "Cyno", "Nahida", "Wanderer", "Alhaitham", "Dehya", "Baizhu", "Lyney", "Wriothesley", "Neuvillette", "Furina", "Navia", "Xianyun", "Chiori", "Sigewinne", "Arlecchino", "Clorinde", "Emilie", "Kinich", "Mualani", "Xilonen", "Chasca", "Mavuika", "Citlali", "Yumemizuki Mizuki", "Varesa", "Escoffier", "Skirk", "Ineffa", "Lauma", "Flins", "Nefer", "Durin", "Columbina", "Zibai", "Varka", "Lohen", "Linnea", "Nicole", "Sandrone", "Vodyanitsa", "Vesna", "Odette", "Diluc", "Jean", "Mona", "Keqing", "Qiqi", "Tighnari", "Dehya", "Yumemizuki Mizuki", "Mizuki"],
      hsr: ["March 7th", "Dan Heng", "Himeko", "Welt", "Kafka", "Silver Wolf", "Arlan", "Asta", "Herta", "Bronya", "Seele", "Serval", "Gepard", "Natasha", "Pela", "Clara", "Sampo", "Hook", "Lynx", "Luka", "Topaz & Numby", "Qingque", "Tingyun", "Luocha", "Jing Yuan", "Blade", "Sushang", "Yukong", "Fu Xuan", "Yanqing", "Guinaifen", "Bailu", "Jingliu", "Dan Heng • Imbibitor Lunae", "Xueyi", "Hanya", "Huohuo", "Jiaoqiu", "Feixiao", "Yunli", "Lingsha", "Moze", "March 7th", "Fugue", "Gallagher", "Argenti", "Ruan Mei", "Aventurine", "Dr. Ratio", "Sparkle", "Black Swan", "Acheron", "Robin", "Firefly", "Misha", "Sunday", "Jade", "Boothill", "Rappa", "The Dahlia", "The Herta", "Aglaea", "Tribbie", "Mydei", "Anaxa", "Cipher", "Castorice", "Phainon", "Hyacine", "Hysilens", "Cerydra", "Evernight", "Dan Heng • Permansor Terrae", "Cyrene", "Sparxie", "Yao Guang", "Pearl", "Ashveil", "Evanescia", "Silver Wolf LV.999", "Mortenax Blade", "Himeko • Nova", "Robin • Summeretto", "Aventurine • Waveflair", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Saber", "Archer", "Rin Tohsaka", "Gilgamesh", "Himeko", "Welt", "Bronya", "Gepard", "Clara", "Yanqing", "Bailu", "March 7th", "Dan Heng", "Himeko", "Welt", "Kafka", "Silver Wolf", "Arlan", "Asta", "Herta", "Bronya", "Seele", "Serval", "Gepard", "Natasha", "Pela", "Clara", "Sampo", "Hook", "Lynx", "Luka", "Topaz & Numby", "Qingque", "Tingyun", "Luocha", "Jing Yuan", "Blade", "Sushang", "Yukong", "Fu Xuan", "Yanqing", "Guinaifen", "Bailu", "Jingliu", "Dan Heng • Imbibitor Lunae", "Xueyi", "Hanya", "Huohuo", "Jiaoqiu", "Feixiao", "Yunli", "Lingsha", "Moze", "March 7th", "Fugue", "Gallagher", "Argenti", "Ruan Mei", "Aventurine", "Dr. Ratio", "Sparkle", "Black Swan", "Acheron", "Robin", "Firefly", "Misha", "Sunday", "Jade", "Boothill", "Rappa", "The Dahlia", "The Herta", "Aglaea", "Tribbie", "Mydei", "Anaxa", "Cipher", "Castorice", "Phainon", "Hyacine", "Hysilens", "Cerydra", "Evernight", "Dan Heng • Permansor Terrae", "Cyrene", "Sparxie", "Yao Guang", "Pearl", "Ashveil", "Evanescia", "Silver Wolf LV.999", "Mortenax Blade", "Himeko • Nova", "Robin • Summeretto", "Aventurine • Waveflair", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Trailblazer", "Saber", "Archer", "Rin Tohsaka", "Gilgamesh"],
      zzz: ["Anby", "Nekomata", "Nicole", "Soldier 11", "Yidhari", "Corin", "Caesar", "Billy", "Miyabi", "Koleda", "Anton", "Ben", "Soukaku", "Lycaon", "Lucy", "Lighter", "Burnice", "Grace", "Ellen", "Harumasa", "Rina", "Yanagi", "Zhu Yuan", "Qingyi", "Jane", "Seth", "Piper", "Hugo", "Orphie & Magus", "Astra Yao", "Evelyn", "Vivian", "Zhao", "Pulchra", "Trigger", "Yixuan", "Soldier 0 - Anby", "Ju Fufu", "Alice", "Yuzuha", "Pan Yinhu", "Ye Shunguang", "Manato", "Lucia", "Seed", "Banyue", "Dialyn", "Sunna", "Aria", "Nangong Yu", "Cissia", "Starlight - Billy", "Promeia", "Pyrois", "Velina", "Norma", "Remielle", "Sigrid", "Claret", "Roxy", "Grace", "Grace Howard", "Koleda", "Koleda Belobog", "Lycaon", "Von Lycaon", "Soldier 11", "Rina", "Alexandrina Sebastiane", "Nekomata", "Nekomiya Mana", "Anby", "Nekomata", "Nicole", "Soldier 11", "Yidhari", "Corin", "Caesar", "Billy", "Miyabi", "Koleda", "Anton", "Ben", "Soukaku", "Lycaon", "Lucy", "Lighter", "Burnice", "Grace", "Ellen", "Harumasa", "Rina", "Yanagi", "Zhu Yuan", "Qingyi", "Jane", "Seth", "Piper", "Hugo", "Orphie & Magus", "Astra Yao", "Evelyn", "Vivian", "Zhao", "Pulchra", "Trigger", "Yixuan", "Soldier 0 - Anby", "Ju Fufu", "Alice", "Yuzuha", "Pan Yinhu", "Ye Shunguang", "Manato", "Lucia", "Seed", "Banyue", "Dialyn", "Sunna", "Aria", "Nangong Yu", "Cissia", "Starlight - Billy", "Promeia", "Pyrois", "Velina", "Norma", "Remielle", "Sigrid", "Claret", "Roxy"],
      wuwa: ["Aalto", "Aemeath", "Augusta", "Baizhi", "Brant", "Buling", "Calcharo", "Camellya", "Cantarella", "Carlotta", "Cartethyia", "Changli", "Chisa", "Chixia", "Ciaccona", "Danjin", "Denia", "Encore", "Galbrena", "Hiyuki", "Hsin", "Iuno", "Jianxin", "Jingran", "Jinhsi", "Jiyan", "Lingyang", "Lucilla", "Lucy", "Lumi", "Lupa", "LuukHerssen", "Lynae", "Mornye", "Mortefi", "Phoebe", "Phrolova", "Qingxiao", "Qiuyuan", "Rebecca", "Roccia", "RoverAeroFemale", "RoverAeroMale", "Roverelectrofemale", "Roverelectromale", "Sanhua", "Shorekeeper", "Sigrika", "Suisui", "Suoming", "Taoqi", "Verina", "XiangliYao", "Yangyang", "YangyangXuanling", "Yinlin", "Youhu", "Yuanwu", "Zani", "Zhezhi", "Verina", "Encore", "Calcharo", "Lingyang", "Jianxin"]
    },
    norm = x => String(x || "").normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, ""),
    contains = (names, name) => names.some(n => norm(n) === norm(name));
  function infer(game, pool, list) {
    pool = String(pool);
    const base = {
        state: "unknown",
        reason: "السجل لا يكفي لتحديد الضمان."
      },
      type = {
        genshin: ["301"],
        hsr: ["11"],
        zzz: ["20011"],
        wuwa: ["1"]
      }[game]?.includes(pool) ? "characters" : {
        genshin: ["302"],
        hsr: ["12"],
        zzz: ["20012"],
        wuwa: ["2"]
      }[game]?.includes(pool) ? "weapons" : null;
    if (!type) return {
      ...base,
      state: "na",
      reason: "هذا البانر له قواعد مستقلة؛ لا نطبّق عليه ضمان بانر الشخصيات العادي."
    };
    if ("wuwa" === game && "weapons" === type) return {
      state: "yes",
      reason: "بانر الأسلحة المحدودة العادي يضمن السلاح المروّج عند نتيجة 5★."
    };
    const last = list.filter(r => String(r.banner) === pool && 5 === r.rank).sort((a, b) => String(a.time).localeCompare(String(b.time)) || String(a.id).length - String(b.id).length || String(a.id).localeCompare(String(b.id))).at(-1);
    if (!last) return base;
    const name = last.name,
      date = String(last.time).slice(0, 10),
      isStandard = contains(standard[game][type], name);
    if ("genshin" === game && "weapons" === type) return {
      ...base,
      last: name,
      reason: "ضمان السلاح المختار يحتاج معرفة الأسلحة المروّجة واختيار المسار ونقاطه؛ اسم السلاح وحده لا يكفي."
    };
    if ("genshin" === game && "characters" === type && isStandard) {
      const key = norm(name);
      if ("keqing" === key && date >= "2021-02-17" && date <= "2021-03-02" || "tighnari" === key && date < "2022-09-28" || "dehya" === key && date < "2023-04-12" || ["mizuki", "yumemizukimizuki"].includes(key) && date < "2025-03-26") return {
        ...base,
        last: name,
        reason: "هذه الشخصية الدائمة ظهرت كبانر مروّج في هذه الفترة؛ لا نستنتج الخسارة من اسمها."
      };
    }
    return isStandard ? {
      state: "yes",
      last: name,
      reason: "آخر نتيجة " + name + " من المجموعة الدائمة؛ النتيجة المحدودة القادمة مضمونة في هذا النوع من البانرات."
    } : "characters" === type && contains(known[game], name) ? {
      state: "no",
      last: name,
      reason: "آخر نتيجة " + name + " محدودة؛ القادمة غير مضمونة وقد تكون محدودة مرة أخرى."
    } : {
      ...base,
      last: name,
      reason: "الاسم " + name + " غير مصنف في قاعدة هذا البانر؛ استخدم التأكيد اليدوي عند معرفتك بالحالة."
    };
  }
  scope.GachifyGuarantee = {
    infer,
    resolve: function (a, pool) {
      const result = infer(a.game, pool, a.list),
        manual = a.manual?.[pool];
      return ["yes", "no"].includes(manual?.guarantee) && "manual" === manual.guaranteeSource ? {
        ...result,
        state: manual.guarantee,
        reason: "تأكيد يدوي من العميل — " + result.reason
      } : result;
    },
    text: function (result) {
      return ("yes" === result.state ? "مضمونة" : "no" === result.state ? "غير مضمونة" : "na" === result.state ? "لا ينطبق" : "غير مؤكد") + " — " + result.reason;
    },
    standard
  };
})(scope);
export const guarantee = scope.GachifyGuarantee;
(function (scope) {
  const banners = {
      genshin: {
        301: "Character Event Wish",
        302: "Weapon Event Wish",
        200: "Standard Wish",
        100: "Beginner’s Wish",
        500: "Chronicled Wish"
      },
      hsr: {
        11: "Character Event Warp",
        12: "Light Cone Event Warp",
        2: "Stellar Warp",
        1: "Departure Warp",
        21: "Character Collaboration Warp",
        22: "Light Cone Collaboration Warp"
      },
      zzz: {
        20011: "Exclusive Channel",
        20012: "W-Engine Channel",
        1e3: "Stable Channel",
        2e3: "Bangboo Channel"
      },
      wuwa: {
        1: "Featured Resonator Convene",
        2: "Featured Weapon Convene",
        3: "Standard Resonator Convene",
        4: "Standard Weapon Convene",
        5: "Novice Convene",
        6: "Beginner’s Choice Convene",
        7: "Convene 7",
        8: "New Voyage Resonator Convene",
        9: "New Voyage Weapon Convene",
        10: "Collaboration Resonator Convene",
        11: "Collaboration Weapon Convene",
        12: "Echoing Resonator Convene",
        13: "Echoing Weapon Convene"
      }
    },
    limited = {
      genshin: ["301"],
      hsr: ["11", "21"],
      zzz: ["20011"],
      wuwa: ["1", "10", "12"]
    },
    fileNames = {
      "hsr/1001.png": ["March 7th"],
      "hsr/1002.png": ["Dan Heng"],
      "hsr/1003.png": ["Himeko"],
      "hsr/1004.png": ["Welt"],
      "hsr/1005.png": ["Kafka"],
      "hsr/1006.png": ["Silver Wolf"],
      "hsr/1008.png": ["Arlan"],
      "hsr/1009.png": ["Asta"],
      "hsr/1013.png": ["Herta"],
      "hsr/1101.png": ["Bronya"],
      "hsr/1102.png": ["Seele"],
      "hsr/1103.png": ["Serval"],
      "hsr/1104.png": ["Gepard"],
      "hsr/1105.png": ["Natasha"],
      "hsr/1106.png": ["Pela"],
      "hsr/1107.png": ["Clara"],
      "hsr/1108.png": ["Sampo"],
      "hsr/1109.png": ["Hook"],
      "hsr/1110.png": ["Lynx"],
      "hsr/1111.png": ["Luka"],
      "hsr/1112.png": ["Topaz & Numby"],
      "hsr/1201.png": ["Qingque"],
      "hsr/1202.png": ["Tingyun"],
      "hsr/1203.png": ["Luocha"],
      "hsr/1204.png": ["Jing Yuan"],
      "hsr/1205.png": ["Blade"],
      "hsr/1206.png": ["Sushang"],
      "hsr/1207.png": ["Yukong"],
      "hsr/1208.png": ["Fu Xuan"],
      "hsr/1209.png": ["Yanqing"],
      "hsr/1210.png": ["Guinaifen"],
      "hsr/1211.png": ["Bailu"],
      "hsr/1212.png": ["Jingliu"],
      "hsr/1213.png": ["Dan Heng • Imbibitor Lunae"],
      "hsr/1214.png": ["Xueyi"],
      "hsr/1215.png": ["Hanya"],
      "hsr/1217.png": ["Huohuo"],
      "hsr/1218.png": ["Jiaoqiu"],
      "hsr/1220.png": ["Feixiao"],
      "hsr/1221.png": ["Yunli"],
      "hsr/1222.png": ["Lingsha"],
      "hsr/1223.png": ["Moze"],
      "hsr/1224.png": ["March 7th"],
      "hsr/1225.png": ["Fugue"],
      "hsr/1301.png": ["Gallagher"],
      "hsr/1302.png": ["Argenti"],
      "hsr/1303.png": ["Ruan Mei"],
      "hsr/1304.png": ["Aventurine"],
      "hsr/1305.png": ["Dr. Ratio"],
      "hsr/1306.png": ["Sparkle"],
      "hsr/1307.png": ["Black Swan"],
      "hsr/1308.png": ["Acheron"],
      "hsr/1309.png": ["Robin"],
      "hsr/1310.png": ["Firefly"],
      "hsr/1312.png": ["Misha"],
      "hsr/1313.png": ["Sunday"],
      "hsr/1314.png": ["Jade"],
      "hsr/1315.png": ["Boothill"],
      "hsr/1317.png": ["Rappa"],
      "hsr/1321.png": ["The Dahlia"],
      "hsr/1401.png": ["The Herta"],
      "hsr/1402.png": ["Aglaea"],
      "hsr/1403.png": ["Tribbie"],
      "hsr/1404.png": ["Mydei"],
      "hsr/1405.png": ["Anaxa"],
      "hsr/1406.png": ["Cipher"],
      "hsr/1407.png": ["Castorice"],
      "hsr/1408.png": ["Phainon"],
      "hsr/1409.png": ["Hyacine"],
      "hsr/1410.png": ["Hysilens"],
      "hsr/1412.png": ["Cerydra"],
      "hsr/1413.png": ["Evernight"],
      "hsr/1414.png": ["Dan Heng • Permansor Terrae"],
      "hsr/1415.png": ["Cyrene"],
      "hsr/1501.png": ["Sparxie"],
      "hsr/1502.png": ["Yao Guang"],
      "hsr/1503.png": ["Pearl"],
      "hsr/1504.png": ["Ashveil"],
      "hsr/1505.png": ["Evanescia"],
      "hsr/1506.png": ["Silver Wolf LV.999"],
      "hsr/1507.png": ["Mortenax Blade"],
      "hsr/1510.png": ["Himeko • Nova"],
      "hsr/1512.png": ["Robin • Summeretto"],
      "hsr/1513.png": ["Aventurine • Waveflair"],
      "hsr/8001.png": ["Trailblazer"],
      "hsr/8002.png": ["Trailblazer"],
      "hsr/8003.png": ["Trailblazer"],
      "hsr/8004.png": ["Trailblazer"],
      "hsr/8005.png": ["Trailblazer"],
      "hsr/8006.png": ["Trailblazer"],
      "hsr/8007.png": ["Trailblazer"],
      "hsr/8008.png": ["Trailblazer"],
      "hsr/8009.png": ["Trailblazer"],
      "hsr/8010.png": ["Trailblazer"],
      "hsr/1014.png": ["Saber"],
      "hsr/1015.png": ["Archer"],
      "hsr/1508.png": ["Rin Tohsaka"],
      "hsr/1509.png": ["Gilgamesh"],
      "zzz/IconRoleCircle01.png": ["Anby"],
      "zzz/IconRoleCircle11.png": ["Nekomata"],
      "zzz/IconRoleCircle12.png": ["Nicole"],
      "zzz/IconRoleCircle05.png": ["Soldier 11"],
      "zzz/IconRoleCircle52.png": ["Yidhari"],
      "zzz/IconRoleCircle09.png": ["Corin"],
      "zzz/IconRoleCircle25.png": ["Caesar"],
      "zzz/IconRoleCircle10.png": ["Billy"],
      "zzz/IconRoleCircle13.png": ["Miyabi"],
      "zzz/IconRoleCircle14.png": ["Koleda"],
      "zzz/IconRoleCircle15.png": ["Anton"],
      "zzz/IconRoleCircle16.png": ["Ben"],
      "zzz/IconRoleCircle17.png": ["Soukaku"],
      "zzz/IconRoleCircle18.png": ["Lycaon"],
      "zzz/IconRoleCircle27.png": ["Lucy"],
      "zzz/IconRoleCircle26.png": ["Lighter"],
      "zzz/IconRoleCircle32.png": ["Burnice"],
      "zzz/IconRoleCircle20.png": ["Grace"],
      "zzz/IconRoleCircle21.png": ["Ellen"],
      "zzz/IconRoleCircle35.png": ["Harumasa"],
      "zzz/IconRoleCircle22.png": ["Rina"],
      "zzz/IconRoleCircle31.png": ["Yanagi"],
      "zzz/IconRoleCircle23.png": ["Zhu Yuan"],
      "zzz/IconRoleCircle29.png": ["Qingyi"],
      "zzz/IconRoleCircle24.png": ["Jane"],
      "zzz/IconRoleCircle30.png": ["Seth"],
      "zzz/IconRoleCircle28.png": ["Piper"],
      "zzz/IconRoleCircle42.png": ["Hugo"],
      "zzz/IconRoleCircle49.png": ["Orphie & Magus"],
      "zzz/IconRoleCircle36.png": ["Astra Yao"],
      "zzz/IconRoleCircle37.png": ["Evelyn"],
      "zzz/IconRoleCircle41.png": ["Vivian"],
      "zzz/IconRoleCircle56.png": ["Zhao"],
      "zzz/IconRoleCircle38.png": ["Pulchra"],
      "zzz/IconRoleCircle39.png": ["Trigger"],
      "zzz/IconRoleCircle44.png": ["Yixuan"],
      "zzz/IconRoleCircle40.png": ["Soldier 0 - Anby"],
      "zzz/IconRoleCircle43.png": ["Ju Fufu"],
      "zzz/IconRoleCircle46.png": ["Alice"],
      "zzz/IconRoleCircle47.png": ["Yuzuha"],
      "zzz/IconRoleCircle45.png": ["Pan Yinhu"],
      "zzz/IconRoleCircle55.png": ["Ye Shunguang"],
      "zzz/IconRoleCircle51.png": ["Manato"],
      "zzz/IconRoleCircle50.png": ["Lucia"],
      "zzz/IconRoleCircle48.png": ["Seed"],
      "zzz/IconRoleCircle53.png": ["Banyue"],
      "zzz/IconRoleCircle54.png": ["Dialyn"],
      "zzz/IconRoleCircle58.png": ["Sunna"],
      "zzz/IconRoleCircle57.png": ["Aria"],
      "zzz/IconRoleCircle59.png": ["Nangong Yu"],
      "zzz/IconRoleCircle60.png": ["Cissia"],
      "zzz/IconRoleCircle62.png": ["Starlight - Billy"],
      "zzz/IconRoleCircle61.png": ["Promeia"],
      "zzz/IconRoleCircle63.png": ["Pyrois"],
      "zzz/IconRoleCircle64.png": ["Velina"],
      "zzz/IconRoleCircle65.png": ["Norma"],
      "zzz/IconRoleCircle67.png": ["Remielle"],
      "zzz/IconRoleCircle66.png": ["Sigrid"],
      "zzz/IconRoleCircle1611.png": ["Claret"],
      "zzz/IconRoleCircle68.png": ["Roxy"],
      "genshin/TCG_Aino.png": ["Aino"],
      "genshin/TCG_Albedo.png": ["Albedo"],
      "genshin/TCG_Alhaitham.png": ["Alhaitham"],
      "genshin/TCG_Amber.png": ["Amber"],
      "genshin/TCG_Arataki_Itto.png": ["Arataki Itto"],
      "genshin/TCG_Arlecchino.png": ["Arlecchino"],
      "genshin/TCG_Baizhu.png": ["Baizhu"],
      "genshin/TCG_Barbara.png": ["Barbara"],
      "genshin/TCG_Beidou.png": ["Beidou"],
      "genshin/TCG_Bennett.png": ["Bennett"],
      "genshin/TCG_Candace.png": ["Candace"],
      "genshin/TCG_Charlotte.png": ["Charlotte"],
      "genshin/TCG_Chasca.png": ["Chasca"],
      "genshin/TCG_Chevreuse.png": ["Chevreuse"],
      "genshin/TCG_Chiori.png": ["Chiori"],
      "genshin/TCG_Chongyun.png": ["Chongyun"],
      "genshin/TCG_Citlali.png": ["Citlali"],
      "genshin/TCG_Clorinde.png": ["Clorinde"],
      "genshin/TCG_Collei.png": ["Collei"],
      "genshin/TCG_Cyno.png": ["Cyno"],
      "genshin/TCG_Dahlia.png": ["Dahlia"],
      "genshin/TCG_Dehya.png": ["Dehya"],
      "genshin/TCG_Diluc.png": ["Diluc"],
      "genshin/TCG_Diona.png": ["Diona"],
      "genshin/TCG_Dori.png": ["Dori"],
      "genshin/TCG_Durin.png": ["Durin"],
      "genshin/TCG_Emilie.png": ["Emilie"],
      "genshin/TCG_Escoffier.png": ["Escoffier"],
      "genshin/TCG_Eula.png": ["Eula"],
      "genshin/TCG_Faruzan.png": ["Faruzan"],
      "genshin/TCG_Fischl.png": ["Fischl"],
      "genshin/TCG_Flins.png": ["Flins"],
      "genshin/TCG_Freminet.png": ["Freminet"],
      "genshin/TCG_Furina.png": ["Furina"],
      "genshin/TCG_Gaming.png": ["Gaming"],
      "genshin/TCG_Ganyu.png": ["Ganyu"],
      "genshin/TCG_Gorou.png": ["Gorou"],
      "genshin/TCG_Hu_Tao.png": ["Hu Tao"],
      "genshin/TCG_Iansan.png": ["Iansan"],
      "genshin/TCG_Ifa.png": ["Ifa"],
      "genshin/TCG_Ineffa.png": ["Ineffa"],
      "genshin/TCG_Jahoda.png": ["Jahoda"],
      "genshin/TCG_Jean.png": ["Jean"],
      "genshin/TCG_Kachina.png": ["Kachina"],
      "genshin/TCG_Kaedehara_Kazuha.png": ["Kaedehara Kazuha"],
      "genshin/TCG_Kaeya.png": ["Kaeya"],
      "genshin/TCG_Kamisato_Ayaka.png": ["Kamisato Ayaka"],
      "genshin/TCG_Kamisato_Ayato.png": ["Kamisato Ayato"],
      "genshin/TCG_Kaveh.png": ["Kaveh"],
      "genshin/TCG_Keqing.png": ["Keqing"],
      "genshin/TCG_Kinich.png": ["Kinich"],
      "genshin/TCG_Kirara.png": ["Kirara"],
      "genshin/TCG_Klee.png": ["Klee"],
      "genshin/TCG_Kujou_Sara.png": ["Kujou Sara"],
      "genshin/TCG_Kuki_Shinobu.png": ["Kuki Shinobu"],
      "genshin/TCG_Lan_Yan.png": ["Lan Yan"],
      "genshin/TCG_Lauma.png": ["Lauma"],
      "genshin/TCG_Layla.png": ["Layla"],
      "genshin/TCG_Lisa.png": ["Lisa"],
      "genshin/TCG_Lynette.png": ["Lynette"],
      "genshin/TCG_Lyney.png": ["Lyney"],
      "genshin/TCG_Mavuika_Nightsoul_s_Blessing.png": ["Mavuika Nightsoul's Blessing"],
      "genshin/TCG_Mavuika.png": ["Mavuika"],
      "genshin/TCG_Mika.png": ["Mika"],
      "genshin/TCG_Mona.png": ["Mona"],
      "genshin/TCG_Mualani.png": ["Mualani"],
      "genshin/TCG_Nahida.png": ["Nahida"],
      "genshin/TCG_Navia.png": ["Navia"],
      "genshin/TCG_Nefer.png": ["Nefer"],
      "genshin/TCG_Neuvillette.png": ["Neuvillette"],
      "genshin/TCG_Nilou.png": ["Nilou"],
      "genshin/TCG_Ningguang.png": ["Ningguang"],
      "genshin/TCG_Noelle.png": ["Noelle"],
      "genshin/TCG_Ororon.png": ["Ororon"],
      "genshin/TCG_Qiqi.png": ["Qiqi"],
      "genshin/TCG_Raiden_Shogun.png": ["Raiden Shogun"],
      "genshin/TCG_Razor.png": ["Razor"],
      "genshin/TCG_Rosaria.png": ["Rosaria"],
      "genshin/TCG_Sangonomiya_Kokomi.png": ["Sangonomiya Kokomi"],
      "genshin/TCG_Sayu.png": ["Sayu"],
      "genshin/TCG_Sethos.png": ["Sethos"],
      "genshin/TCG_Shenhe.png": ["Shenhe"],
      "genshin/TCG_Shikanoin_Heizou.png": ["Shikanoin Heizou"],
      "genshin/TCG_Sigewinne.png": ["Sigewinne"],
      "genshin/TCG_Skirk_Seven-Phase_Flash.png": ["Skirk Seven-Phase Flash"],
      "genshin/TCG_Skirk.png": ["Skirk"],
      "genshin/TCG_Sucrose.png": ["Sucrose"],
      "genshin/TCG_Tartaglia.png": ["Tartaglia"],
      "genshin/TCG_Thoma.png": ["Thoma"],
      "genshin/TCG_Tighnari.png": ["Tighnari"],
      "genshin/TCG_Varesa.png": ["Varesa"],
      "genshin/TCG_Venti.png": ["Venti"],
      "genshin/TCG_Wanderer.png": ["Wanderer"],
      "genshin/TCG_Wriothesley.png": ["Wriothesley"],
      "genshin/TCG_Xiangling.png": ["Xiangling"],
      "genshin/TCG_Xianyun.png": ["Xianyun"],
      "genshin/TCG_Xiao.png": ["Xiao"],
      "genshin/TCG_Xilonen.png": ["Xilonen"],
      "genshin/TCG_Xingqiu.png": ["Xingqiu"],
      "genshin/TCG_Xinyan.png": ["Xinyan"],
      "genshin/TCG_Yae_Miko.png": ["Yae Miko"],
      "genshin/TCG_Yanfei.png": ["Yanfei"],
      "genshin/TCG_Yaoyao.png": ["Yaoyao"],
      "genshin/TCG_Yelan.png": ["Yelan"],
      "genshin/TCG_Yoimiya.png": ["Yoimiya"],
      "genshin/TCG_Yumemizuki_Mizuki.png": ["Yumemizuki Mizuki"],
      "genshin/TCG_Yun_Jin.png": ["Yun Jin"],
      "genshin/TCG_Zhongli.png": ["Zhongli"],
      "wuwa/Aalto.png": ["Aalto"],
      "wuwa/Aemeath.png": ["Aemeath"],
      "wuwa/Augusta.png": ["Augusta"],
      "wuwa/Baizhi.png": ["Baizhi"],
      "wuwa/Brant.png": ["Brant"],
      "wuwa/Buling.png": ["Buling"],
      "wuwa/Calcharo.png": ["Calcharo"],
      "wuwa/Camellya.png": ["Camellya"],
      "wuwa/Cantarella.png": ["Cantarella"],
      "wuwa/Carlotta.png": ["Carlotta"],
      "wuwa/Cartethyia.png": ["Cartethyia"],
      "wuwa/Changli.png": ["Changli"],
      "wuwa/Chisa.png": ["Chisa"],
      "wuwa/Chixia.png": ["Chixia"],
      "wuwa/Ciaccona.png": ["Ciaccona"],
      "wuwa/Danjin.png": ["Danjin"],
      "wuwa/Denia.png": ["Denia"],
      "wuwa/Encore.png": ["Encore"],
      "wuwa/Galbrena.png": ["Galbrena"],
      "wuwa/Hiyuki.png": ["Hiyuki"],
      "wuwa/Hsin.png": ["Hsin"],
      "wuwa/Iuno.png": ["Iuno"],
      "wuwa/Jianxin.png": ["Jianxin"],
      "wuwa/Jingran.png": ["Jingran"],
      "wuwa/Jinhsi.png": ["Jinhsi"],
      "wuwa/Jiyan.png": ["Jiyan"],
      "wuwa/Lingyang.png": ["Lingyang"],
      "wuwa/Lucilla.png": ["Lucilla"],
      "wuwa/Lucy.png": ["Lucy"],
      "wuwa/Lumi.png": ["Lumi"],
      "wuwa/Lupa.png": ["Lupa"],
      "wuwa/LuukHerssen.png": ["LuukHerssen"],
      "wuwa/Lynae.png": ["Lynae"],
      "wuwa/Mornye.png": ["Mornye"],
      "wuwa/Mortefi.png": ["Mortefi"],
      "wuwa/Phoebe.png": ["Phoebe"],
      "wuwa/Phrolova.png": ["Phrolova"],
      "wuwa/Qingxiao.png": ["Qingxiao"],
      "wuwa/Qiuyuan.png": ["Qiuyuan"],
      "wuwa/Rebecca.png": ["Rebecca"],
      "wuwa/Roccia.png": ["Roccia"],
      "wuwa/RoverAeroFemale.png": ["RoverAeroFemale"],
      "wuwa/RoverAeroMale.png": ["RoverAeroMale"],
      "wuwa/Roverelectrofemale.png": ["Roverelectrofemale"],
      "wuwa/Roverelectromale.png": ["Roverelectromale"],
      "wuwa/Sanhua.png": ["Sanhua"],
      "wuwa/Shorekeeper.png": ["Shorekeeper"],
      "wuwa/Sigrika.png": ["Sigrika"],
      "wuwa/Suisui.png": ["Suisui"],
      "wuwa/Suoming.png": ["Suoming"],
      "wuwa/Taoqi.png": ["Taoqi"],
      "wuwa/Verina.png": ["Verina"],
      "wuwa/XiangliYao.png": ["XiangliYao"],
      "wuwa/Yangyang.png": ["Yangyang"],
      "wuwa/YangyangXuanling.png": ["YangyangXuanling"],
      "wuwa/Yinlin.png": ["Yinlin"],
      "wuwa/Youhu.png": ["Youhu"],
      "wuwa/Yuanwu.png": ["Yuanwu"],
      "wuwa/Zani.png": ["Zani"],
      "wuwa/Zhezhi.png": ["Zhezhi"]
    },
    endpoint = "https://api.gachify.sa/character-avatars.php",
    normalize = s => String(s || "").normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
  let catalogPromise = null;
  function catalog() {
    return catalogPromise || (catalogPromise = (async () => {
      const control = new AbortController(),
        timer = setTimeout(() => control.abort(), 8e3);
      try {
        const r = await fetch(endpoint, {
          credentials: "omit",
          cache: "default",
          signal: control.signal
        });
        if (!r.ok) throw Error();
        const data = await r.json(),
          lookup = /* @__PURE__ */new Map();
        for (const a of data.avatars || []) {
          if ("string" != typeof a.file || !/^(genshin|hsr|zzz|wuwa)\/[A-Za-z0-9_-]+\.png$/.test(a.file)) continue;
          const game = a.file.split("/")[0],
            names = [...(fileNames[a.file] || []), a.name, "wuwa" === game ? a.id : null].filter(Boolean);
          for (const name of names) lookup.set(game + ":" + normalize(name), a.file);
        }
        return lookup;
      } catch (e) {
        return /* @__PURE__ */new Map();
      } finally {
        clearTimeout(timer);
      }
    })()), catalogPromise;
  }
  function applyNames(D) {
    for (const [g, names] of Object.entries(banners)) D.games[g].banners = {
      ...names
    };
  }
  const api = {
    banners,
    normalize,
    isLimited: (g, b) => limited[g]?.includes(String(b)) || false,
    imageUrl: async (g, name) => {
      const file = (await catalog()).get(g + ":" + normalize(name));
      return file ? endpoint + "?image=" + encodeURIComponent(file) : null;
    },
    applyNames
  };
  scope.GachifyPityLooks = api, applyNames(scope.GachifyPityData);
})(scope);
export const pityLooks = scope.GachifyPityLooks;
