using System;
using UnityEngine;

namespace OriginOrbit
{
    // The web save is intentionally separate. IDs are stable across localized names.
    [Serializable]
    public sealed class OrbitCatalog
    {
        public int version;
        public Ship[] ships;
        public Pilot[] crew;
        public Planet[] planets;
        public Operation[] operations;
        public Device[] devices;
        public Phenomenon[] phenomena;
        public MaterialInfo[] materials;
        public Encounter[] encounters;
        public Difficulty[] difficulties;
        public Contract[] contracts;
        public Upgrade[] shipUpgrades;
        public Technology[] technologies;
        public Model[] models;

        [Serializable] public class Ship
        {
            public string id, portrait;
            public int unlock, slots;
            public float speed, accel, turn, armor, active, cycle, range, delay;
        }
        [Serializable] public class Pilot
        {
            public string id, name, role, color, skill, description, melee, ranged, combo, trigger;
            public int unlock;
            public float cooldown;
        }
        [Serializable] public class Planet
        {
            public string id, name, site, liquid, vent, ambient, guild, chart, boss, tip, reply, commission;
            public string[] weather;
            public int value, bonus, earthBid;
            public float temperature, pressure, liquidK, ventK;
        }
        [Serializable] public class Operation { public string id, name, goal; public int target; }
        [Serializable] public class Device { public string id, name, effect, synergy; }
        [Serializable] public class Phenomenon { public string planet, name, report, effect; public int price; }
        [Serializable] public class MaterialInfo { public string id, name, formula, phase, use; public bool cryo; }
        [Serializable] public class Encounter { public int leg; public string planet; public int[] seconds, hp; }
        [Serializable] public class Difficulty { public string id; public float damage, hp, tell, rate, supply, pay; }
        [Serializable] public class Contract { public string id; public int cost; }
        [Serializable] public class Upgrade { public string id; public int[] cost; }
        [Serializable] public class Technology { public string id; public int price, data; }
        [Serializable] public class Model { public string path; public bool source; }

        public static OrbitCatalog Read(TextAsset source)
        {
            if (source == null) throw new ArgumentNullException(nameof(source));
            return Validate(JsonUtility.FromJson<OrbitCatalog>(source.text));
        }

        public static OrbitCatalog Validate(OrbitCatalog data)
        {
            if (data == null || data.version != 1 || data.ships == null || data.crew == null ||
                data.planets == null || data.encounters == null)
                throw new FormatException("Unsupported or incomplete Origin Orbit catalog");
            if (data.materials == null || data.technologies == null ||
                data.ships.Length != 11 || data.crew.Length != 8 || data.planets.Length != 3)
                throw new FormatException("Missing roster or planetary data");
            foreach (var planet in data.planets)
            {
                if (planet == null || String.IsNullOrEmpty(planet.id) || planet.earthBid <= 0 ||
                    String.IsNullOrEmpty(planet.commission))
                    throw new FormatException("Invalid planetary exchange");
                foreach (var key in new[] {planet.liquid, planet.vent, planet.ambient})
                    if (!Array.Exists(data.materials, m => m.id == key))
                        throw new FormatException("Unknown material " + key);
            }
            foreach (var id in new[] {"atlas", "jump", "lens"})
                if (!Array.Exists(data.technologies, tech => tech.id == id && tech.price > 0 && tech.data > 0))
                    throw new FormatException("Missing deep flight technology " + id);
            foreach (var wave in data.encounters)
                if (!Array.Exists(data.planets, p => p.id == wave.planet))
                    throw new FormatException("Unknown planet " + wave.planet);
            return data;
        }
    }
}
