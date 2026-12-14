using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;

namespace WitcherAPI.Services
{
    public class GoogleTranslationService
    {
        private readonly HttpClient _httpClient;
        private readonly string _apiKey;

        public GoogleTranslationService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _apiKey = configuration["Google:TranslateApiKey"];
        }

        public async Task<string> TranslateAsync(string text, string targetLanguage)
        {
            if (string.IsNullOrWhiteSpace(_apiKey))
            {
                throw new InvalidOperationException(
                    "Google Translate is not configured. Set the Google__TranslateApiKey environment variable.");
            }

            var url = "https://translation.googleapis.com/language/translate/v2?key=" +
                Uri.EscapeDataString(_apiKey);
            var values = new Dictionary<string, string>
            {
                ["q"] = text,
                ["target"] = targetLanguage,
                ["format"] = "text"
            };

            using (var content = new FormUrlEncodedContent(values))
            using (var response = await _httpClient.PostAsync(url, content))
            {
                if (!response.IsSuccessStatusCode)
                {
                    throw new HttpRequestException(
                        $"Google Translate returned HTTP {(int)response.StatusCode}.");
                }

                var responseBody = await response.Content.ReadAsStringAsync();
                using (var document = JsonDocument.Parse(responseBody))
                {
                    var translations = document.RootElement
                        .GetProperty("data")
                        .GetProperty("translations");
                    if (translations.GetArrayLength() == 0)
                    {
                        throw new InvalidOperationException("Google Translate returned no translation.");
                    }

                    var translatedText = translations[0].GetProperty("translatedText").GetString();
                    return WebUtility.HtmlDecode(translatedText ?? "");
                }
            }
        }
    }
}
