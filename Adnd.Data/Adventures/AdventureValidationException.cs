namespace Adnd.Data.Adventures;

public sealed class AdventureValidationException : Exception
{
    public IReadOnlyList<string> Errors { get; }

    public AdventureValidationException(IReadOnlyList<string> errors, Exception? inner = null)
        : base(string.Join(Environment.NewLine, errors), inner)
    {
        Errors = errors;
    }
}
