using System;
using System.Collections.Generic;
using System.Linq;
using Adnd.Core.Config;
using Adnd.Core.Monsters;

namespace Adnd.Data.Monsters;

public static class EqMonsterImporter
{
    // The first attack is the normal hit; extra attacks of the stat block (kicks) are left out of the proof of concept.
    public static Monster Convert(EqMonsterJsonModel eq, GameRules rules)
    {
        var level = (eq.LevelMin + eq.LevelMax) / 2.0;
        var (hitDice, extra) = EqConversion.HitDice(level, rules.EqLevelFactor);
        var hit = eq.Attacks.FirstOrDefault();
        var json = new MonsterJsonModel
        {
            Name = eq.Name,
            Type = eq.Type,
            Class = "Fighter",
            Alignment = eq.Alignment,
            Intelligence = "Low",
            NumberOfAppearancesMin = eq.NumberOfAppearancesMin,
            NumberOfAppearancesMax = eq.NumberOfAppearancesMax,
            ArmorClass = EqConversion.ArmorClass(eq.ArmorClass, rules.EqACFactor),
            HitDice = hitDice,
            HitDiceType = 8,
            ExtraHitPoints = extra,
            NumberOfAttacks = Math.Max(1, eq.AttacksPerRound),
            Size = eq.Size,
            InLairPercent = "0",
            TreasureType = eq.TreasureType,
            Source = nameof(Sources.EQ),
            Level = (int)Math.Round(level),
            BaseXPValue = 20 + 10 * hitDice,
            XPValuePerHitPoint = 2 * hitDice,
            Morale = new MonsterMoraleJson { Value = 10 },
            Attacks = hit == null ? new List<MonsterAttackJson>() : new List<MonsterAttackJson>
            {
                new() { Name = hit.Name, NumberOfAttacks = 1, Damage = EqConversion.Damage(hit.DamageMin, hit.DamageMax, rules.EqDamageFactor) }
            }
        };
        var monster = MonsterImporter.Convert(json);
        monster.Zones = eq.Zones.ToList();
        monster.Drops = eq.Drops.Select(d => new Adnd.Core.Items.EqDrop(d.Item, d.Chance)).ToList();
        monster.DropTables = eq.DropTables.Select(t => new Adnd.Core.Items.EqDropTable(t.Name, t.Chance, Math.Max(1, t.Rolls),
            t.Items.Select(d => new Adnd.Core.Items.EqDrop(d.Item, d.Chance)).ToList())).ToList();
        if (eq.Coins != null)
        {
            Adnd.Core.Items.EqCoinRange Range(EqCoinRangeJson r) => new(r.Min, Math.Max(r.Min, r.Max));
            monster.Coins = new Adnd.Core.Items.EqCoins(Range(eq.Coins.Platinum), Range(eq.Coins.Gold), Range(eq.Coins.Silver), Range(eq.Coins.Copper));
        }
        monster.EqLevel = (int)Math.Round((eq.LevelMin + eq.LevelMax) / 2.0, MidpointRounding.AwayFromZero);
        monster.EqOriginal = new EqOriginalStats(eq.LevelMin, eq.LevelMax, eq.ArmorClass, eq.HitPointsMin, eq.HitPointsMax,
            eq.Attacks.Select(a => (a.Name, a.DamageMin, a.DamageMax)).ToList(), rules.EqLevelFactor, rules.EqACFactor, rules.EqDamageFactor)
        {
            WikiUrl = Uri.TryCreate(eq.WikiUrl, UriKind.Absolute, out var wiki)
                && wiki.Scheme == Uri.UriSchemeHttps && wiki.Host == "wiki.project1999.com"
                && wiki.IsDefaultPort && wiki.UserInfo.Length == 0 && wiki.AbsolutePath.Length > 1 ? wiki : null
        };
        monster.DungeonLevel = 0;
        return monster;
    }
}
