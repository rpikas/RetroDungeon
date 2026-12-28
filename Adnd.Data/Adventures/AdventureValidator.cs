using Adnd.Core.Adventures;

namespace Adnd.Data.Adventures;

/// <summary>Collects every problem as "file: id: message" instead of stopping at the first.</summary>
internal static class AdventureValidator
{
    public static IReadOnlyList<string> ValidateDefinition(AdventureDefinition definition, string adventureId, string folder)
        => new DefinitionCheck(definition, folder).Run(adventureId);

    public static IReadOnlyList<string> ValidateState(
        AdventureState state, string adventureId, int currentVersion, AdventureDefinition? definition, string file)
    {
        var errors = new List<string>();
        void Error(string message) => errors.Add($"{file}: {message}");

        if (!string.Equals(state.AdventureId, adventureId, StringComparison.OrdinalIgnoreCase))
            Error($"AdventureId '{state.AdventureId}' does not match '{adventureId}'.");
        if (state.Version != currentVersion)
            Error($"Version must be {currentVersion}.");
        if (string.IsNullOrWhiteSpace(state.CurrentRegionId))
            Error("CurrentRegionId is required.");
        if (string.IsNullOrWhiteSpace(state.CurrentLocationId))
            Error("CurrentLocationId is required.");
        if (state.ElapsedTurns < 0)
            Error("ElapsedTurns cannot be negative.");
        if (state.RandomDraws < 0)
            Error("RandomDraws cannot be negative.");

        foreach (var (id, value) in state.LocationStates)
            if (value == null) Error($"LocationStates '{id}' is null.");
        foreach (var (id, value) in state.DoorStates)
            if (value == null) Error($"DoorStates '{id}' is null.");
        foreach (var (id, value) in state.EncounterRecords)
            if (value == null) Error($"EncounterRecords '{id}' is null.");
        foreach (var (id, value) in state.NpcStates)
            if (value == null) Error($"NpcStates '{id}' is null.");
        foreach (var (id, value) in state.Antagonists)
            if (value == null) Error($"Antagonists '{id}' is null.");
        if (state.ScheduledActions.Any(a => a == null))
            Error("ScheduledActions contains null.");

        if (definition == null || errors.Count > 0)
            return errors;

        var location = definition.Locations.FirstOrDefault(l => l.Id == state.CurrentLocationId);
        if (location == null)
            Error($"CurrentLocationId '{state.CurrentLocationId}' does not exist.");
        else if (location.RegionId != state.CurrentRegionId)
            Error($"Location '{location.Id}' is not in region '{state.CurrentRegionId}'.");

        foreach (var (id, antagonist) in state.Antagonists)
        {
            if (definition.Antagonists.All(a => a.Id != id))
                Error($"Antagonist '{id}' does not exist.");
            if (definition.Locations.All(l => l.Id != antagonist.LocationId))
                Error($"Antagonist '{id}' is at unknown location '{antagonist.LocationId}'.");
        }

        foreach (var id in state.NpcStates.Keys)
            if (definition.Npcs.All(n => n.Id != id))
                Error($"NPC '{id}' does not exist.");

        foreach (var scheduled in state.ScheduledActions)
            if (definition.Events.All(e => e.Id != scheduled.EventId))
                Error($"Scheduled event '{scheduled.EventId}' does not exist.");

        if (definition.Fortune is { } deck && state.FortuneConfiguration is { } cards)
        {
            if (cards.Count != deck.Slots.Count || deck.Slots.Any(s => !cards.ContainsKey(s.Id)))
                Error("FortuneConfiguration must have one card for every slot.");
            if (cards.Values.Any(card => card == null || deck.Find(card) == null))
                Error("FortuneConfiguration has a card that is not in the deck.");
            if (cards.Values.Distinct().Count() != cards.Count)
                Error("FortuneConfiguration has the same card twice.");
        }

        return errors;
    }

    private sealed class DefinitionCheck
    {
        private readonly AdventureDefinition _definition;
        private readonly string _folder;
        private readonly List<string> _errors = new();

        private Dictionary<string, AdventureRegion> _regions = new();
        private Dictionary<string, AdventureLocation> _locations = new();
        private Dictionary<string, AdventureEvent> _events = new();
        private Dictionary<string, AdventureEncounter> _encounters = new();
        private Dictionary<string, ActiveAntagonist> _antagonists = new();
        private Dictionary<string, AdventureDoor> _doors = new();
        private Dictionary<string, AdventureTreasure> _treasures = new();
        private Dictionary<string, AdventureNpc> _npcs = new();
        private Dictionary<string, EncounterTable> _tables = new();

        public DefinitionCheck(AdventureDefinition definition, string folder)
        {
            _definition = definition;
            _folder = folder;
        }

        public IReadOnlyList<string> Run(string adventureId)
        {
            _regions = Index(_definition.Regions, r => r.Id, "regions.json");
            _locations = Index(_definition.Locations, l => l.Id, "locations.json");
            _events = Index(_definition.Events, e => e.Id, "events.json");
            _encounters = Index(_definition.Encounters, e => e.Id, "encounters.json");
            _antagonists = Index(_definition.Antagonists, a => a.Id, "antagonists.json");
            _doors = Index(_definition.Doors, d => d.Id, "doors.json");
            _treasures = Index(_definition.Treasures, t => t.Id, "treasures.json");
            _npcs = Index(_definition.Npcs, n => n.Id, "npcs.json");
            _tables = Index(_definition.EncounterTables, t => t.Id, "encounter-tables.json");

            CheckHeader(adventureId);
            foreach (var door in _doors.Values) CheckDoor(door);
            foreach (var treasure in _treasures.Values) CheckTreasure(treasure);
            foreach (var npc in _npcs.Values) CheckNpc(npc);
            foreach (var table in _tables.Values) CheckTable(table);
            foreach (var region in _regions.Values) CheckRegion(region);
            foreach (var location in _locations.Values) CheckLocation(location);
            foreach (var adventureEvent in _events.Values) CheckEvent(adventureEvent);
            foreach (var encounter in _encounters.Values) CheckEncounter(encounter);
            foreach (var antagonist in _antagonists.Values) CheckAntagonist(antagonist);
            if (_definition.Fortune != null) CheckFortune(_definition.Fortune);
            return _errors;
        }

        private void CheckFortune(FortuneDeck deck)
        {
            const string file = "fortune.json";
            var ranks = Index(deck.Ranks, r => r.Rank, file);
            var suits = Index(deck.Suits, s => s.Suit, file);
            var goals = Index(deck.Goals, g => g.Id, file);
            var slots = Index(deck.Slots, s => s.Id, file);
            if (slots.Count == 0 || ranks.Count * suits.Count < slots.Count)
                Error(file, "Slots", "needs at least one slot and no more slots than cards.");

            void Optional(string? textId, string id, string field)
            {
                if (textId != null)
                    TextReference(textId, file, id, field);
            }

            Optional(deck.IntroTextId, "deck", "IntroTextId");
            foreach (var rank in ranks.Values)
            {
                Reference(_locations, rank.LocationId, file, rank.Rank, "LocationId");
                Reference(goals, rank.GoalId, file, rank.Rank, "GoalId");
                Optional(rank.PlaceTextId, rank.Rank, "PlaceTextId");
            }

            foreach (var suit in suits.Values)
                Optional(suit.TextId, suit.Suit, "TextId");
            foreach (var goal in goals.Values)
                Optional(goal.TextId, goal.Id, "TextId");
            foreach (var slot in slots.Values)
            {
                Optional(slot.TextId, slot.Id, "TextId");
                if (new[] { slot.ItemId, slot.AntagonistId, slot.GoalForAntagonistId }.Count(t => t != null) != 1)
                    Error(file, slot.Id, "Exactly one of ItemId, AntagonistId, or GoalForAntagonistId is required.");
                if (slot.ItemId != null)
                    TextReference(slot.ItemId, file, slot.Id, "ItemId");
                if (slot.AntagonistId != null)
                    Reference(_antagonists, slot.AntagonistId, file, slot.Id, "AntagonistId");
                if (slot.GoalForAntagonistId != null)
                    Reference(_antagonists, slot.GoalForAntagonistId, file, slot.Id, "GoalForAntagonistId");
            }
        }

        private Dictionary<string, T> Index<T>(List<T> items, Func<T, string> id, string file) where T : class
        {
            var result = new Dictionary<string, T>(StringComparer.Ordinal);
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (var i = 0; i < items.Count; i++)
            {
                if (items[i] == null)
                    Error(file, $"#{i}", "entry is null.");
                else if (string.IsNullOrWhiteSpace(id(items[i])))
                    Error(file, $"#{i}", "Id is required.");
                else if (!seen.Add(id(items[i])))
                    Error(file, id(items[i]), "duplicate Id.");
                else
                    result.Add(id(items[i]), items[i]);
            }

            return result;
        }

        private void CheckHeader(string adventureId)
        {
            const string file = "adventure.json";
            var id = _definition.Id;
            if (_definition.SchemaVersion != AdventureDefinition.CurrentSchemaVersion)
                Error(file, id, $"unsupported SchemaVersion {_definition.SchemaVersion}.");
            if (!string.Equals(id, adventureId, StringComparison.OrdinalIgnoreCase))
                Error(file, id, $"Id does not match the requested adventure '{adventureId}'.");
            Required(_definition.Name, file, id, "Name");

            var levels = _definition.RecommendedLevels;
            if (levels.Minimum < 1 || levels.Maximum < levels.Minimum)
                Error(file, id, "RecommendedLevels must satisfy 1 <= Minimum <= Maximum.");

            Reference(_regions, _definition.StartingRegionId, file, id, "StartingRegionId");
            Reference(_locations, _definition.StartingLocationId, file, id, "StartingLocationId");
            if (_locations.TryGetValue(_definition.StartingLocationId, out var start)
                && start.RegionId != _definition.StartingRegionId)
            {
                Error(file, id, "StartingLocationId is not in StartingRegionId.");
            }

            if (_definition.VictoryCondition == null)
                Error(file, id, "VictoryCondition is required.");
            else
                CheckCondition(_definition.VictoryCondition, file, id);
            if (_definition.FailureCondition != null)
                CheckCondition(_definition.FailureCondition, file, id);

            var time = _definition.Time;
            if (time.StartingHour is < 0 or > 23 || time.SunriseHour is < 0 or > 23 || time.SunsetHour is < 0 or > 23
                || time.SunriseHour >= time.SunsetHour)
            {
                Error(file, id, "Time needs hours 0-23 with SunriseHour before SunsetHour.");
            }
        }

        private void CheckDoor(AdventureDoor door)
        {
            const string file = "doors.json";
            Reference(_locations, door.From, file, door.Id, "From");
            Reference(_locations, door.To, file, door.Id, "To");
            if (door.From == door.To)
                Error(file, door.Id, "From and To must differ.");
            if (door.DetectOnD6 is < 1 or > 6)
                Error(file, door.Id, "DetectOnD6 must be 1-6.");
            foreach (var textId in new[] { door.LockedTextId, door.FoundTextId, door.UnlockedTextId })
                if (textId != null)
                    TextReference(textId, file, door.Id, "Text id");
        }

        private void CheckTreasure(AdventureTreasure treasure)
        {
            const string file = "treasures.json";
            var id = treasure.Id;
            Reference(_locations, treasure.LocationId, file, id, "LocationId");
            if (treasure.GuardEncounterId != null)
                Reference(_encounters, treasure.GuardEncounterId, file, id, "GuardEncounterId");
            if (treasure.TextId != null)
                TextReference(treasure.TextId, file, id, "TextId");
            if (treasure.Gold != null && !DiceExpression.TryParse(treasure.Gold, out _))
                Error(file, id, $"Gold '{treasure.Gold}' is not valid.");
            if (treasure.Gold == null && treasure.Items.Count == 0)
                Error(file, id, "A treasure needs Items or Gold.");
            foreach (var item in treasure.Items)
                Required(item, file, id, "Items entry");
        }

        private void CheckNpc(AdventureNpc npc)
        {
            const string file = "npcs.json";
            Required(npc.Name, file, npc.Id, "Name");
            Reference(_locations, npc.LocationId, file, npc.Id, "LocationId");
            if (npc.DialogueId != null)
                TextReference(npc.DialogueId, file, npc.Id, "DialogueId");
        }

        private void CheckTable(EncounterTable table)
        {
            const string file = "encounter-tables.json";
            if (table.ChancePercent is < 1 or > 100)
                Error(file, table.Id, "ChancePercent must be 1-100.");
            if (table.Entries.Count == 0)
                Error(file, table.Id, "Entries cannot be empty.");
            foreach (var entry in table.Entries)
            {
                if (entry == null)
                {
                    Error(file, table.Id, "Entries contains null.");
                    continue;
                }

                Reference(_encounters, entry.EncounterId, file, table.Id, "EncounterId");
                if (entry.Weight < 1)
                    Error(file, table.Id, "Weight must be at least 1.");
            }
        }

        private void CheckRegion(AdventureRegion region)
        {
            const string file = "regions.json";
            Required(region.Name, file, region.Id, "Name");
            if (region.EncounterCheckEveryTurns < 0)
                Error(file, region.Id, "EncounterCheckEveryTurns cannot be negative.");
            if (region.TurnsPerMove < 1)
                Error(file, region.Id, "TurnsPerMove must be at least 1.");
            if (region.RandomEncounterTableId != null)
                Reference(_tables, region.RandomEncounterTableId, file, region.Id, "RandomEncounterTableId");
            if (region.NightEncounterTableId != null)
                Reference(_tables, region.NightEncounterTableId, file, region.Id, "NightEncounterTableId");
        }

        private void CheckLocation(AdventureLocation location)
        {
            const string file = "locations.json";
            var id = location.Id;
            Required(location.Name, file, id, "Name");
            Reference(_regions, location.RegionId, file, id, "RegionId");
            if (location.X.HasValue != location.Y.HasValue)
                Error(file, id, "X and Y must be given together.");
            if (location.EncounterId != null)
                Reference(_encounters, location.EncounterId, file, id, "EncounterId");
            if (location.DescriptionId != null)
                TextReference(location.DescriptionId, file, id, "DescriptionId");
            if (location.LockedTextId != null)
                TextReference(location.LockedTextId, file, id, "LockedTextId");
            foreach (var link in location.Links)
                Reference(_locations, link, file, id, "Links");
            foreach (var eventId in location.EntryEventIds)
                EventReference(eventId, AdventureTrigger.OnEnter, id, "EntryEventIds");
            foreach (var eventId in location.ExitEventIds)
                EventReference(eventId, AdventureTrigger.OnExit, id, "ExitEventIds");
            foreach (var interaction in location.Interactions)
            {
                if (interaction == null)
                    Error(file, id, "Interactions contains null.");
                else
                    EventReference(interaction.ActionId, interaction.Trigger, id, "Interactions");
            }
        }

        private void EventReference(string eventId, AdventureTrigger trigger, string locationId, string field)
        {
            const string file = "locations.json";
            if (Reference(_events, eventId, file, locationId, field) && _events[eventId].Trigger != trigger)
                Error(file, locationId, $"{field}: event '{eventId}' does not have trigger {trigger}.");
        }

        private void CheckEvent(AdventureEvent adventureEvent)
        {
            const string file = "events.json";
            var id = adventureEvent.Id;
            if (adventureEvent.LocationId != null)
                Reference(_locations, adventureEvent.LocationId, file, id, "LocationId");
            if (adventureEvent.RegionId != null)
                Reference(_regions, adventureEvent.RegionId, file, id, "RegionId");
            if (adventureEvent.ToLocationId != null)
                Reference(_locations, adventureEvent.ToLocationId, file, id, "ToLocationId");
            if (adventureEvent.NpcId != null)
                Reference(_npcs, adventureEvent.NpcId, file, id, "NpcId");

            foreach (var condition in adventureEvent.Conditions)
            {
                if (condition == null)
                    Error(file, id, "Conditions contains null.");
                else
                    CheckCondition(condition, file, id);
            }

            foreach (var action in adventureEvent.Actions)
            {
                if (action == null)
                    Error(file, id, "Actions contains null.");
                else
                    CheckAction(action, "events.json", id);
            }
        }

        private void CheckCondition(AdventureCondition condition, string file, string id)
        {
            var field = $"{condition.Type} condition";
            var hasRange = condition.AtLeast.HasValue || condition.AtMost.HasValue;
            switch (condition.Type)
            {
                case AdventureConditionType.Flag:
                    Required(condition.Flag, file, id, $"{field} Flag");
                    if (condition.ExpectedValue.HasValue == hasRange)
                        Error(file, id, $"{field} needs either Equals or AtLeast/AtMost.");
                    break;
                case AdventureConditionType.PartyLevel:
                    if (!hasRange)
                        Error(file, id, $"{field} needs AtLeast or AtMost.");
                    break;
                case AdventureConditionType.Random:
                    if (condition.Chance is not (>= 1 and <= 100))
                        Error(file, id, $"{field} Chance must be 1-100.");
                    break;
                case AdventureConditionType.Location:
                    Reference(_locations, condition.Target, file, id, field);
                    break;
                case AdventureConditionType.Region:
                    Reference(_regions, condition.Target, file, id, field);
                    break;
                case AdventureConditionType.EncounterCompleted:
                    Reference(_encounters, condition.Target, file, id, field);
                    break;
                case AdventureConditionType.EventCompleted:
                    Reference(_events, condition.Target, file, id, field);
                    break;
                case AdventureConditionType.TimeOfDay:
                    if (condition.Target is not ("Day" or "Night"))
                        Error(file, id, $"{field} Target must be Day or Night.");
                    break;
                case AdventureConditionType.NpcAttitude:
                    Reference(_npcs, condition.Target, file, id, field);
                    if (string.IsNullOrWhiteSpace(condition.ExpectedValue?.Text))
                        Error(file, id, $"{field} needs Equals with the attitude.");
                    break;
                case AdventureConditionType.NpcFollowing:
                    Reference(_npcs, condition.Target, file, id, field);
                    break;
                case AdventureConditionType.TreasureLooted:
                    Reference(_treasures, condition.Target, file, id, field);
                    break;
                default:
                    Required(condition.Target, file, id, $"{field} Target");
                    break;
            }
        }

        private void CheckAction(AdventureAction action, string file, string id)
        {
            var field = $"{action.Type} action";
            switch (action.Type)
            {
                case AdventureActionType.ReadFortune:
                    if (_definition.Fortune == null)
                        Error(file, id, $"{field} needs fortune.json.");
                    break;
                case AdventureActionType.SetDoorLocked:
                    Reference(_doors, action.Target, file, id, field);
                    if (action.Value?.Boolean == null)
                        Error(file, id, $"{field} Value must be true or false.");
                    break;
                case AdventureActionType.RevealDoor:
                    Reference(_doors, action.Target, file, id, field);
                    break;
                case AdventureActionType.SetNpcAttitude:
                    Reference(_npcs, action.Target, file, id, field);
                    if (string.IsNullOrWhiteSpace(action.Value?.Text))
                        Error(file, id, $"{field} Value must be the attitude.");
                    break;
                case AdventureActionType.MoveNpc:
                    Reference(_npcs, action.Target, file, id, field);
                    Reference(_locations, action.LocationId, file, id, $"{field} LocationId");
                    break;
                case AdventureActionType.SetNpcFollowing:
                    Reference(_npcs, action.Target, file, id, field);
                    if (action.Value?.Boolean == null)
                        Error(file, id, $"{field} Value must be true or false.");
                    break;
                case AdventureActionType.DisplayText:
                    TextReference(action.TextId, file, id, $"{field} TextId");
                    break;
                case AdventureActionType.SetFlag:
                    Required(action.Flag, file, id, $"{field} Flag");
                    if (action.Value == null)
                        Error(file, id, $"{field} Value is required.");
                    if (action.Amount is <= 0)
                        Error(file, id, $"{field} Amount must be a positive number of turns.");
                    break;
                case AdventureActionType.IncrementFlag:
                case AdventureActionType.ClearFlag:
                    Required(action.Flag, file, id, $"{field} Flag");
                    break;
                case AdventureActionType.GrantItem:
                case AdventureActionType.RemoveItem:
                case AdventureActionType.StartDialogue:
                    Required(action.Target, file, id, $"{field} Target");
                    break;
                case AdventureActionType.MoveParty:
                case AdventureActionType.RevealLocation:
                case AdventureActionType.HideLocation:
                    Reference(_locations, action.Target, file, id, field);
                    break;
                case AdventureActionType.SetLocked:
                    Reference(_locations, action.Target, file, id, field);
                    if (action.Value?.Boolean == null)
                        Error(file, id, $"{field} Value must be true or false.");
                    break;
                case AdventureActionType.StartEncounter:
                    Reference(_encounters, action.Target, file, id, field);
                    break;
                case AdventureActionType.SetAntagonistState:
                    Reference(_antagonists, action.Target, file, id, field);
                    if (!Enum.GetNames<AntagonistStatus>().Contains(action.Value?.Text))
                        Error(file, id, $"{field} Value must be one of {string.Join(", ", Enum.GetNames<AntagonistStatus>())}.");
                    break;
                case AdventureActionType.ScheduleAction:
                    Reference(_events, action.Target, file, id, field);
                    if (action.Amount is not > 0)
                        Error(file, id, $"{field} Amount must be a positive number of turns.");
                    break;
            }
        }

        private void CheckEncounter(AdventureEncounter encounter)
        {
            const string file = "encounters.json";
            var id = encounter.Id;
            if (encounter.Groups.Count == 0)
                Error(file, id, "Groups cannot be empty.");
            if (encounter.AntagonistId != null)
                Reference(_antagonists, encounter.AntagonistId, file, id, "AntagonistId");
            if (encounter.MaxRounds < 0)
                Error(file, id, "MaxRounds cannot be negative.");
            if (encounter.WithdrawAtHitPointPercent is < 0 or > 99)
                Error(file, id, "WithdrawAtHitPointPercent must be 0-99.");

            foreach (var action in encounter.VictoryActions.Concat(encounter.EscapeActions).Concat(encounter.DefeatActions))
            {
                if (action == null)
                    Error(file, id, "Outcome actions contain null.");
                else
                    CheckAction(action, file, id);
            }

            foreach (var group in encounter.Groups)
            {
                if (group == null)
                {
                    Error(file, id, "Groups contains null.");
                    continue;
                }

                Required(group.MonsterId, file, id, "MonsterId");
                if (!DiceExpression.TryParse(group.CountExpression, out _))
                    Error(file, id, $"CountExpression '{group.CountExpression}' is not valid.");
            }
        }

        private void CheckAntagonist(ActiveAntagonist antagonist)
        {
            const string file = "antagonists.json";
            var id = antagonist.Id;
            Required(antagonist.Name, file, id, "Name");
            Required(antagonist.MonsterId, file, id, "MonsterId");
            Reference(_locations, antagonist.StartingLocationId, file, id, "StartingLocationId");
            if (antagonist.TombLocationId != null)
                Reference(_locations, antagonist.TombLocationId, file, id, "TombLocationId");
            if (antagonist.EncounterId != null)
                Reference(_encounters, antagonist.EncounterId, file, id, "EncounterId");
            foreach (var attack in Index(antagonist.Attacks, a => a.Id, file).Values)
            {
                Reference(_encounters, attack.EncounterId, file, id, "Attacks.EncounterId");
                if (attack.TextId != null)
                    TextReference(attack.TextId, file, id, "Attacks.TextId");
            }

            foreach (var textId in antagonist.RetreatForms)
                TextReference(textId, file, id, "RetreatForms");
            if (antagonist.TombTextId != null)
                TextReference(antagonist.TombTextId, file, id, "TombTextId");
            if (antagonist.TombHours > 0 && antagonist.TombLocationId == null)
                Error(file, id, "TombHours needs a TombLocationId.");
            foreach (var condition in antagonist.DestroyConditions)
            {
                if (condition == null)
                    Error(file, id, "DestroyConditions contains null.");
                else
                    CheckCondition(condition, file, id);
            }

            foreach (var action in antagonist.DestroyActions)
            {
                if (action == null)
                    Error(file, id, "DestroyActions contains null.");
                else
                    CheckAction(action, file, id);
            }

            if (antagonist.KnowledgeCheckChancePercent is < 0 or > 100)
                Error(file, id, "KnowledgeCheckChancePercent must be 0-100.");
            if (antagonist.TombHours < 0)
                Error(file, id, "TombHours cannot be negative.");
            if (antagonist.RetreatTurns < 0)
                Error(file, id, "RetreatTurns cannot be negative.");
            if (antagonist.Attacks.Count > 0 && antagonist.AttackWithinTurns <= 0)
                Error(file, id, "Attacks need a positive AttackWithinTurns.");
        }

        private void TextReference(string? textId, string file, string id, string field)
        {
            if (textId == null || !_definition.Texts.ContainsKey(textId))
                Error(file, id, $"{field} refers to unknown text '{textId}'.");
        }

        private void Required(string? value, string file, string id, string field)
        {
            if (string.IsNullOrWhiteSpace(value))
                Error(file, id, $"{field} is required.");
        }

        private bool Reference<T>(Dictionary<string, T> known, string? value, string file, string id, string field)
        {
            if (value != null && known.ContainsKey(value))
                return true;

            Error(file, id, $"{field} refers to unknown id '{value}'.");
            return false;
        }

        private void Error(string file, string id, string message)
            => _errors.Add($"{Path.Combine(_folder, file)}: {id}: {message}");
    }
}
