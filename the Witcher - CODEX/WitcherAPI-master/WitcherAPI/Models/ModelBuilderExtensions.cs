using Microsoft.EntityFrameworkCore;
using System;

namespace WitcherAPI.Models
{
    public static class ModelBuilderExtensions
    {
        public static void Seed(this ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Monster>().HasData(
                new Monster { Id = 1, Name = "Griffin", Class = "Hybrid", VulnerableTo = "Aard, Hybrid oil", Occurrence = "Mountains and rocky grasslands", Description = "A large predator combining the features of an eagle and a lion.", ImageUrl = "" },
                new Monster { Id = 2, Name = "Leshen", Class = "Relict", VulnerableTo = "Igni, Relict oil, Torch", Occurrence = "Dense forests and ancient woods", Description = "An ancient forest being that draws power from roots and ancient trees.", ImageUrl = "" },
                new Monster { Id = 3, Name = "Werewolf", Class = "Cursed One", VulnerableTo = "Cursed oil, Yrden, Silver sword", Occurrence = "Forest settlements and wilderness", Description = "A brutally strong beast carrying fragments of human memory.", ImageUrl = "" },
                new Monster { Id = 4, Name = "Nekker", Class = "Ogroid", VulnerableTo = "Ogroid oil, Yrden", Occurrence = "Nests and abandoned mines", Description = "A small but aggressive creature that lives in underground colonies.", ImageUrl = "" },
                new Monster { Id = 5, Name = "Fiend", Class = "Relict", VulnerableTo = "Relict oil, Samum, Devil's puffball", Occurrence = "Dark woods and marshlands", Description = "A massive relict with a third eye capable of tracking opponents.", ImageUrl = "" },
                new Monster { Id = 6, Name = "Bruxa", Class = "Vampire", VulnerableTo = "Black Blood, Vampire oil, Quen", Occurrence = "Ruins and nocturnal forests", Description = "A higher vampire form known for extreme speed and a devastating shriek.", ImageUrl = "" },
                new Monster { Id = 7, Name = "Drowner", Class = "Necrophage", VulnerableTo = "Necrophage oil, Igni, Silver sword", Occurrence = "Riverbanks and marshes", Description = "A drowned necrophage encountered near rivers and marshes.", ImageUrl = "" },
                new Monster { Id = 8, Name = "Ghoul", Class = "Necrophage", VulnerableTo = "Necrophage oil, Igni, Aard", Occurrence = "Battlefields and graveyards", Description = "A ravenous necrophage that gains strength near the remains of the dead.", ImageUrl = "" }
            );

            modelBuilder.Entity<Armor>().HasData(
                new Armor { Id = 1, Name = "Temerian Armor", Type = "Armor", Category = "Medium", Protection = "High slashing resistance", Effects = "Balanced protection", Weight = 14f, Price = 620, ImageUrl = "" },
                new Armor { Id = 2, Name = "Griffin Armor", Type = "Armor", Category = "Witcher set", Protection = "Magic and slashing resistance", Effects = "Sign intensity and stamina", Weight = 12f, Price = 1500, ImageUrl = "" },
                new Armor { Id = 3, Name = "Feline Armor", Type = "Armor", Category = "Witcher set", Protection = "Moderate resistance", Effects = "Attack power and critical chance", Weight = 9f, Price = 1100, ImageUrl = "" },
                new Armor { Id = 4, Name = "Ursine Armor", Type = "Heavy armor", Category = "Witcher set", Protection = "Very high resistance", Effects = "Strong defense and adrenaline", Weight = 18f, Price = 1750, ImageUrl = "" }
            );

            modelBuilder.Entity<Weapon>().HasData(
                new Weapon { Id = 1, Name = "Aerondight", Category = "Relic", Type = "Silver sword", Damage = "Luminescent silver damage", Effects = "Damage grows with perfect strikes", Weight = 2.5f, Price = 1800, ImageUrl = "" },
                new Weapon { Id = 2, Name = "Mastercrafted Silver Sword", Category = "Crafted", Type = "Silver sword", Damage = "High silver damage", Effects = "Strong against monsters", Weight = 1.9f, Price = 1250, ImageUrl = "" },
                new Weapon { Id = 3, Name = "Feline Steel Sword", Category = "Witcher set", Type = "Steel sword", Damage = "Fast steel damage", Effects = "Critical chance bonus", Weight = 2.1f, Price = 980, ImageUrl = "" },
                new Weapon { Id = 4, Name = "Geralt's Crossbow", Category = "Common", Type = "Crossbow", Damage = "Ranged damage", Effects = "Knocks down flying monsters", Weight = 1.3f, Price = 160, ImageUrl = "" }
            );
            //modelBuilder.Entity<Character>().HasData(
                //new Character { Id = 1, Name = "Geralt of Revia", ImageUrl = "https://raw.githubusercontent.com/diwashrestha/WitcherAPI/master/image/character/Geralt_of_Rivia.png", Alias ="null", HairColor = "Milk White", EyeColor = "Amber", Race = "Human", Gender="Male", Titles = "Knight" ,Abilities = "Swordsmanship, Alchemy, Signs ", Profession = "Witcher", Description = "Geralt of Rivia was a legendary witcher of the School of the Wolf active throughout the 13th century. He loved the sorceress Yennefer, considered the love of his life despite their tumultuous relationship, and became Ciri's adoptive father. During the Trial of the Grasses, Geralt exhibited unusual tolerance for the mutagens that grant witchers their abilities. Accordingly, Geralt was subjected to further experimental mutagens which rendered his hair white and may have given him greater speed, strength, and stamina than his fellow witchers.  Despite his title, Geralt did not hail from the city of Rivia. After being left with the witchers by his mother, Visenna, he grew up in their keep of Kaer Morhen in the realm of Kaedwen. In the interest of appearing more trustworthy to potential clients, young witchers were encouraged to make up surnames for themselves by master Vesemir. As his first choice, Geralt chose Geralt Roger Eric du Haute - Bellegarde, but this choice was dismissed by Vesemir as silly and pretentious, so Geralt was all that remained of his chosen name. Of Rivia was a more practical alternative and Geralt even went so far as to adopt a Rivian accent to appear more authentic. Later, Queen Meve of Lyria knighted him for his valor in the Battle for the Bridge on the Yaruga conferring on him the formal title of Rivia, which amused him.[1] He, therefore, became a true knight." });
        }
    }
}