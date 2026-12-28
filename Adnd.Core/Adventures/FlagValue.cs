using System.Text.Json;
using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

/// <summary>A flag value: exactly one of boolean, whole number or text, written to JSON as that bare value.</summary>
[JsonConverter(typeof(FlagValueConverter))]
public readonly record struct FlagValue
{
    public bool? Boolean { get; private init; }
    public long? Number { get; private init; }
    public string? Text { get; private init; }

    public static implicit operator FlagValue(bool value) => new() { Boolean = value };
    public static implicit operator FlagValue(long value) => new() { Number = value };
    public static implicit operator FlagValue(string value) => new() { Text = value };

    public override string ToString() => Boolean?.ToString() ?? Number?.ToString() ?? Text ?? string.Empty;
}

public sealed class FlagValueConverter : JsonConverter<FlagValue>
{
    public override FlagValue Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        => reader.TokenType switch
        {
            JsonTokenType.True => true,
            JsonTokenType.False => false,
            JsonTokenType.Number when reader.TryGetInt64(out var number) => number,
            JsonTokenType.String => reader.GetString()!,
            _ => throw new JsonException("A flag value must be a boolean, a whole number or a string.")
        };

    public override void Write(Utf8JsonWriter writer, FlagValue value, JsonSerializerOptions options)
    {
        if (value.Boolean is { } boolean)
            writer.WriteBooleanValue(boolean);
        else if (value.Number is { } number)
            writer.WriteNumberValue(number);
        else if (value.Text is { } text)
            writer.WriteStringValue(text);
        else
            throw new JsonException("Cannot write an empty flag value.");
    }
}
