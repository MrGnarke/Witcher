using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using WitcherAPI.Models;
using WitcherAPI.Services;

namespace WitcherAPI.Controllers
{
    [Route("[controller]")]
    [ApiController]
    public class CodexController : ControllerBase
    {
        private readonly WitcherDbContext _context;
        private readonly IWebHostEnvironment _environment;
        private readonly GoogleTranslationService _translationService;

        public CodexController(
            WitcherDbContext context,
            IWebHostEnvironment environment,
            GoogleTranslationService translationService)
        {
            _context = context;
            _environment = environment;
            _translationService = translationService;
        }

        [HttpGet("Monsters")]
        public async Task<IActionResult> GetMonsters()
        {
            var entries = await _context.CodexEntries
                .AsNoTracking()
                .Where(entry => entry.Kind == "monster")
                .OrderBy(entry => entry.Id)
                .ToArrayAsync();
            return Ok(entries.Select(ToMonster).ToArray());
        }

        [HttpGet("Armors")]
        public async Task<IActionResult> GetArmors()
        {
            var entries = await _context.CodexEntries
                .AsNoTracking()
                .Where(entry => entry.Kind == "armor")
                .OrderBy(entry => entry.Id)
                .ToArrayAsync();
            return Ok(entries.Select(ToArmor).ToArray());
        }

        [HttpGet("Atlas")]
        public async Task<IActionResult> GetAtlas()
        {
            var entries = await _context.CodexEntries
                .AsNoTracking()
                .Where(entry => entry.Kind == "atlas")
                .OrderBy(entry => entry.Id)
                .ToArrayAsync();
            return Ok(entries.Select(ToAtlas).ToArray());
        }

        [HttpGet("Characters")]
        public async Task<IActionResult> GetCharacters()
        {
            var entries = await _context.CodexEntries
                .AsNoTracking()
                .Where(entry => entry.Kind == "character")
                .OrderBy(entry => entry.Id)
                .ToArrayAsync();
            return Ok(entries.Select(ToCharacter).ToArray());
        }

        [HttpPost("Translate")]
        public async Task<IActionResult> Translate([FromBody] TranslationRequest request)
        {
            if (!CanWrite())
            {
                return NotFound();
            }

            if (request == null || string.IsNullOrWhiteSpace(request.Text) ||
                request.Text.Length > 5000 ||
                !new[] { "pl", "en", "pt" }.Contains(request.TargetLanguage))
            {
                return BadRequest("Text (up to 5000 characters) and target language pl, en, or pt are required.");
            }

            try
            {
                var translatedText = await _translationService.TranslateAsync(
                    request.Text.Trim(),
                    request.TargetLanguage);
                return Ok(new { translation = translatedText });
            }
            catch (InvalidOperationException error)
            {
                return StatusCode(503, error.Message);
            }
            catch (HttpRequestException error)
            {
                return StatusCode(502, error.Message);
            }
            catch (TaskCanceledException)
            {
                return StatusCode(504, "Google Translate timed out.");
            }
        }

        [HttpPost("Monsters")]
        public async Task<IActionResult> CreateMonster([FromBody] CodexEntryRequest request)
        {
            if (!CanWrite())
            {
                return NotFound();
            }

            if (!HasCommonFields(request) ||
                !HasTranslations(request.DescriptionPl, request.DescriptionEn, request.DescriptionPt) ||
                !HasTranslations(request.OccurrencePl, request.OccurrenceEn, request.OccurrencePt) ||
                !HasTranslations(request.VulnerabilitiesPl, request.VulnerabilitiesEn, request.VulnerabilitiesPt))
            {
                return BadRequest("Monster names, categories, descriptions, occurrence, and vulnerabilities are required in PL, EN, and PT.");
            }

            var entry = CreateEntry(request, "monster");
            _context.CodexEntries.Add(entry);
            await _context.SaveChangesAsync();
            return Ok(ToMonster(entry));
        }

        [HttpPost("Armors")]
        public async Task<IActionResult> CreateArmor([FromBody] CodexEntryRequest request)
        {
            if (!CanWrite())
            {
                return NotFound();
            }

            if (!HasCommonFields(request) ||
                !HasTranslations(request.TypePl, request.TypeEn, request.TypePt) ||
                !HasTranslations(request.ProtectionPl, request.ProtectionEn, request.ProtectionPt) ||
                !HasTranslations(request.EffectsPl, request.EffectsEn, request.EffectsPt))
            {
                return BadRequest("Armor names, categories, types, protection, and effects are required in PL, EN, and PT.");
            }

            if (request.Weight < 0 || request.Price < 0)
            {
                return BadRequest("Weight and price cannot be negative.");
            }

            var entry = CreateEntry(request, "armor");
            _context.CodexEntries.Add(entry);
            await _context.SaveChangesAsync();
            return Ok(ToArmor(entry));
        }

        [HttpPost("Atlas")]
        public async Task<IActionResult> CreateAtlasEntry([FromBody] CodexEntryRequest request)
        {
            if (!CanWrite())
            {
                return NotFound();
            }

            if (!HasCommonFields(request) ||
                !HasTranslations(request.RegionPl, request.RegionEn, request.RegionPt) ||
                !HasTranslations(request.DescriptionPl, request.DescriptionEn, request.DescriptionPt))
            {
                return BadRequest("Place names, types, regions, and descriptions are required in PL, EN, and PT.");
            }

            var entry = CreateEntry(request, "atlas");
            _context.CodexEntries.Add(entry);
            await _context.SaveChangesAsync();
            return Ok(ToAtlas(entry));
        }

        [HttpPost("Characters")]
        public async Task<IActionResult> CreateCharacter([FromBody] CodexEntryRequest request)
        {
            if (!CanWrite())
            {
                return NotFound();
            }

            if (!HasCommonFields(request) ||
                !HasTranslations(request.RacePl, request.RaceEn, request.RacePt) ||
                !HasTranslations(request.RolePl, request.RoleEn, request.RolePt) ||
                !HasTranslations(request.DescriptionPl, request.DescriptionEn, request.DescriptionPt) ||
                !HasOptionalTranslations(request.AliasPl, request.AliasEn, request.AliasPt) ||
                !HasOptionalTranslations(request.AffiliationPl, request.AffiliationEn, request.AffiliationPt))
            {
                return BadRequest("Character names, categories, races, roles, and descriptions are required in PL, EN, and PT. Aliases and affiliations are optional but must be complete when provided.");
            }

            var entry = CreateEntry(request, "character");
            _context.CodexEntries.Add(entry);
            await _context.SaveChangesAsync();
            return Ok(ToCharacter(entry));
        }

        private bool CanWrite()
        {
            var remoteAddress = HttpContext.Connection.RemoteIpAddress;
            if (_environment.EnvironmentName != Environments.Development || remoteAddress == null)
            {
                return false;
            }

            if (remoteAddress.IsIPv4MappedToIPv6)
            {
                remoteAddress = remoteAddress.MapToIPv4();
            }

            return IPAddress.IsLoopback(remoteAddress);
        }

        private static bool HasCommonFields(CodexEntryRequest request)
        {
            return request != null &&
                HasTranslations(request.NamePl, request.NameEn, request.NamePt) &&
                HasTranslations(request.CategoryPl, request.CategoryEn, request.CategoryPt);
        }

        private static bool HasTranslations(string pl, string en, string pt)
        {
            return !string.IsNullOrWhiteSpace(pl) &&
                !string.IsNullOrWhiteSpace(en) &&
                !string.IsNullOrWhiteSpace(pt);
        }

        private static bool HasOptionalTranslations(string pl, string en, string pt)
        {
            return (string.IsNullOrWhiteSpace(pl) &&
                string.IsNullOrWhiteSpace(en) &&
                string.IsNullOrWhiteSpace(pt)) ||
                HasTranslations(pl, en, pt);
        }

        private static CodexEntry CreateEntry(CodexEntryRequest request, string kind)
        {
            return new CodexEntry
            {
                Kind = kind,
                NamePl = request.NamePl.Trim(),
                NameEn = request.NameEn.Trim(),
                NamePt = request.NamePt.Trim(),
                AliasPl = Clean(request.AliasPl),
                AliasEn = Clean(request.AliasEn),
                AliasPt = Clean(request.AliasPt),
                RacePl = Clean(request.RacePl),
                RaceEn = Clean(request.RaceEn),
                RacePt = Clean(request.RacePt),
                AffiliationPl = Clean(request.AffiliationPl),
                AffiliationEn = Clean(request.AffiliationEn),
                AffiliationPt = Clean(request.AffiliationPt),
                RolePl = Clean(request.RolePl),
                RoleEn = Clean(request.RoleEn),
                RolePt = Clean(request.RolePt),
                RegionPl = Clean(request.RegionPl),
                RegionEn = Clean(request.RegionEn),
                RegionPt = Clean(request.RegionPt),
                CategoryPl = request.CategoryPl.Trim(),
                CategoryEn = request.CategoryEn.Trim(),
                CategoryPt = request.CategoryPt.Trim(),
                TypePl = Clean(request.TypePl),
                TypeEn = Clean(request.TypeEn),
                TypePt = Clean(request.TypePt),
                DescriptionPl = Clean(request.DescriptionPl),
                DescriptionEn = Clean(request.DescriptionEn),
                DescriptionPt = Clean(request.DescriptionPt),
                OccurrencePl = Clean(request.OccurrencePl),
                OccurrenceEn = Clean(request.OccurrenceEn),
                OccurrencePt = Clean(request.OccurrencePt),
                VulnerabilitiesPl = Clean(request.VulnerabilitiesPl),
                VulnerabilitiesEn = Clean(request.VulnerabilitiesEn),
                VulnerabilitiesPt = Clean(request.VulnerabilitiesPt),
                ProtectionPl = Clean(request.ProtectionPl),
                ProtectionEn = Clean(request.ProtectionEn),
                ProtectionPt = Clean(request.ProtectionPt),
                EffectsPl = Clean(request.EffectsPl),
                EffectsEn = Clean(request.EffectsEn),
                EffectsPt = Clean(request.EffectsPt),
                ImageUrl = Clean(request.ImageUrl),
                Weight = request.Weight,
                Price = request.Price
            };
        }

        private static string Clean(string value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static object ToMonster(CodexEntry entry)
        {
            return new
            {
                id = "codex-monster-" + entry.Id,
                name = new { pl = entry.NamePl, en = entry.NameEn, pt = entry.NamePt },
                category = new { pl = entry.CategoryPl, en = entry.CategoryEn, pt = entry.CategoryPt },
                description = new { pl = entry.DescriptionPl, en = entry.DescriptionEn, pt = entry.DescriptionPt },
                occurrence = new { pl = entry.OccurrencePl, en = entry.OccurrenceEn, pt = entry.OccurrencePt },
                vulnerabilities = new
                {
                    pl = SplitList(entry.VulnerabilitiesPl),
                    en = SplitList(entry.VulnerabilitiesEn),
                    pt = SplitList(entry.VulnerabilitiesPt)
                },
                image = entry.ImageUrl ?? ""
            };
        }

        private static object ToArmor(CodexEntry entry)
        {
            return new
            {
                id = "codex-armor-" + entry.Id,
                name = new { pl = entry.NamePl, en = entry.NameEn, pt = entry.NamePt },
                category = new { pl = entry.CategoryPl, en = entry.CategoryEn, pt = entry.CategoryPt },
                type = new { pl = entry.TypePl, en = entry.TypeEn, pt = entry.TypePt },
                damage = new { pl = entry.ProtectionPl, en = entry.ProtectionEn, pt = entry.ProtectionPt },
                effects = new { pl = entry.EffectsPl, en = entry.EffectsEn, pt = entry.EffectsPt },
                weight = entry.Weight,
                price = entry.Price,
                kind = "armor",
                image = entry.ImageUrl ?? ""
            };
        }

        private static object ToAtlas(CodexEntry entry)
        {
            return new
            {
                id = "codex-atlas-" + entry.Id,
                name = new { pl = entry.NamePl, en = entry.NameEn, pt = entry.NamePt },
                category = new { pl = entry.CategoryPl, en = entry.CategoryEn, pt = entry.CategoryPt },
                region = new { pl = entry.RegionPl, en = entry.RegionEn, pt = entry.RegionPt },
                description = new { pl = entry.DescriptionPl, en = entry.DescriptionEn, pt = entry.DescriptionPt },
                image = entry.ImageUrl ?? ""
            };
        }

        private static object ToCharacter(CodexEntry entry)
        {
            return new
            {
                id = "codex-character-" + entry.Id,
                name = new { pl = entry.NamePl, en = entry.NameEn, pt = entry.NamePt },
                category = new { pl = entry.CategoryPl, en = entry.CategoryEn, pt = entry.CategoryPt },
                aliases = new { pl = entry.AliasPl, en = entry.AliasEn, pt = entry.AliasPt },
                race = new { pl = entry.RacePl, en = entry.RaceEn, pt = entry.RacePt },
                affiliation = new { pl = entry.AffiliationPl, en = entry.AffiliationEn, pt = entry.AffiliationPt },
                role = new { pl = entry.RolePl, en = entry.RoleEn, pt = entry.RolePt },
                description = new { pl = entry.DescriptionPl, en = entry.DescriptionEn, pt = entry.DescriptionPt },
                image = entry.ImageUrl ?? ""
            };
        }

        private static string[] SplitList(string value)
        {
            return (value ?? "")
                .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(item => item.Trim())
                .Where(item => item.Length > 0)
                .ToArray();
        }
    }

    public class CodexEntryRequest
    {
        public string NamePl { get; set; }
        public string NameEn { get; set; }
        public string NamePt { get; set; }
        public string AliasPl { get; set; }
        public string AliasEn { get; set; }
        public string AliasPt { get; set; }
        public string RacePl { get; set; }
        public string RaceEn { get; set; }
        public string RacePt { get; set; }
        public string AffiliationPl { get; set; }
        public string AffiliationEn { get; set; }
        public string AffiliationPt { get; set; }
        public string RolePl { get; set; }
        public string RoleEn { get; set; }
        public string RolePt { get; set; }
        public string RegionPl { get; set; }
        public string RegionEn { get; set; }
        public string RegionPt { get; set; }
        public string CategoryPl { get; set; }
        public string CategoryEn { get; set; }
        public string CategoryPt { get; set; }
        public string TypePl { get; set; }
        public string TypeEn { get; set; }
        public string TypePt { get; set; }
        public string DescriptionPl { get; set; }
        public string DescriptionEn { get; set; }
        public string DescriptionPt { get; set; }
        public string OccurrencePl { get; set; }
        public string OccurrenceEn { get; set; }
        public string OccurrencePt { get; set; }
        public string VulnerabilitiesPl { get; set; }
        public string VulnerabilitiesEn { get; set; }
        public string VulnerabilitiesPt { get; set; }
        public string ProtectionPl { get; set; }
        public string ProtectionEn { get; set; }
        public string ProtectionPt { get; set; }
        public string EffectsPl { get; set; }
        public string EffectsEn { get; set; }
        public string EffectsPt { get; set; }
        public string ImageUrl { get; set; }
        public float? Weight { get; set; }
        public int? Price { get; set; }
    }

    public class TranslationRequest
    {
        public string Text { get; set; }
        public string TargetLanguage { get; set; }
    }
}
