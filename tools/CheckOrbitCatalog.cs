using System;
using System.IO;
using Newtonsoft.Json;
using OriginOrbit;

// CLI schema smoke test. Only the Unity player runs JsonUtility itself.
internal static class CheckOrbitCatalog
{
    public static int Main(string[] args)
    {
        var data = OrbitCatalog.Validate(JsonConvert.DeserializeObject<OrbitCatalog>(File.ReadAllText(args[0])));
        Console.WriteLine("Read {0} ships, {1} pilots, {2} planets and {3} models",
            data.ships.Length, data.crew.Length, data.planets.Length, data.models.Length);
        data.planets[0].earthBid = 0;
        try { OrbitCatalog.Validate(data); }
        catch (FormatException) { return 0; }
        throw new InvalidDataException("Empty Earth bids should fail validation");
    }
}
