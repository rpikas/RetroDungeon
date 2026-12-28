namespace Adnd.Game.Combat;

internal static class EncounterHeader
{
    public static string Format(int count, string name, bool singleGroupDescription, string details)
    {
        var total = singleGroupDescription ? "" : $"{count}  ";
        return $"1)  {total}{name}{details}";
    }
}
