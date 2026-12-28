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

        foreach (var scheduled in state.ScheduledActions)
            if (definition.Events.All(e => e.Id != scheduled.EventId))
                Error($"Scheduled event '{scheduled.EventId}' does not exist.");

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

            CheckHeader(adventureId);
            foreach (var region in _regions.Values) CheckRegion(region);
            foreach (var location in _locations.Values) CheckLocation(location);
            foreach (var adventureEvent in _events.Values) CheckEvent(adventureEvent);
            foreach (var encounter in _encounters.Values) CheckEncounter(encounter);
            foreach (var antagonist in _antagonists.Values) CheckAntagonist(antagonist);
            return _errors;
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
        }

        private void CheckRegion(AdventureRegion region)
        {
            const string file = "regions.json";
            Required(region.Name, file, region.Id, "Name");
            if (region.EncounterCheckEveryTurns < 0)
                Error(file, region.Id, "EncounterCheckEveryTurns cannot be negative.");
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
                    CheckAction(action, id);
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
                default:
                    Required(condition.Target, file, id, $"{field} Target");
                    break;
            }
        }

        private void CheckAction(AdventureAction action, string id)
        {
            const string file = "events.json";
            var field = $"{action.Type} action";
            switch (action.Type)
            {
                case AdventureActionType.DisplayText:
                    TextReference(action.TextId, file, id, $"{field} TextId");
                    break;
                case AdventureActionType.SetFlag:
                    Required(action.Flag, file, id, $"{field} Flag");
                    if (action.Value == null)
                        Error(file, id, $"{field} Value is required.");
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
            foreach (var encounterId in antagonist.ServantEncounterIds)
                Reference(_encounters, encounterId, file, id, "ServantEncounterIds");
            if (antagonist.KnowledgeCheckChancePercent is < 0 or > 100)
                Error(file, id, "KnowledgeCheckChancePercent must be 0-100.");
            if (antagonist.TombHours < 0)
                Error(file, id, "TombHours cannot be negative.");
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
