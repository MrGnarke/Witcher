using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.EntityFrameworkCore;
using WitcherAPI.Models;
using System;
using System.Data;
using System.Reflection;
using System.IO;
using Microsoft.OpenApi.Models;
using WitcherAPI.Services;

namespace WitcherAPI
{
    public class Startup
    {
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        public IConfiguration Configuration { get; }

        // This method gets called by the runtime. Use this method to add services to the container.
        [Obsolete]
        public void ConfigureServices(IServiceCollection services)
        {
            var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
            var connectionName = environment == "Production" ? "WitcherDBProd" : "WitcherDatabase";
            var connection = Configuration.GetConnectionString(connectionName);

            services.AddDbContext<WitcherDbContext>(options => options.UseSqlite(connection));
            services.AddHttpClient<GoogleTranslationService>(client =>
            {
                client.Timeout = TimeSpan.FromSeconds(15);
            });
            services.AddControllers();

            services.AddCors(options =>
            {
                options.AddPolicy("CodexFrontend", policy =>
                {
                    policy.WithOrigins(
                            "http://127.0.0.1:8080",
                            "http://localhost:8080")
                        .AllowAnyHeader()
                        .AllowAnyMethod();
                });
            });



            // Register the Swaager generator
            services.AddSwaggerGen(c =>
            {
                c.SwaggerDoc("v1", new OpenApiInfo
                {
                    Title = "Witcher 3 API",
                    Description = "<img src=\"https://raw.githubusercontent.com/diwashrestha/WitcherAPI/master/witcherapi.png\" /> " +
                    "<br><br> The Witcher 3 API catalogs the characters, weapons, monsters,armors found in the world of the  <a href=\"https://thewitcher.com/en/witcher3\">The Witcher 3: Wild Hunt</a> Game. " +
                    "It is created as fun project to help users discover the world of witcher and consume data using the HTTP requests and interact with them.",
                    Contact = new OpenApiContact
                    {
                        Name = "Diwash Shrestha",
                        Url = new Uri("http://diwashrestha.com.np/"),
                    }
                });
                c.IncludeXmlComments(string.Format(@"bin\WitcherAPI.xml"));
            });

        }

        // This method gets called by the runtime. Use this method to configure the HTTP request pipeline.
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            using (var scope = app.ApplicationServices.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<WitcherDbContext>();
                db.Database.EnsureCreated();
                db.Database.ExecuteSqlRaw(@"
                    CREATE TABLE IF NOT EXISTS ""CodexEntries"" (
                        ""Id"" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        ""Kind"" TEXT NOT NULL,
                        ""NamePl"" TEXT NOT NULL, ""NameEn"" TEXT NOT NULL, ""NamePt"" TEXT NOT NULL,
                        ""AliasPl"" TEXT NULL, ""AliasEn"" TEXT NULL, ""AliasPt"" TEXT NULL,
                        ""RacePl"" TEXT NULL, ""RaceEn"" TEXT NULL, ""RacePt"" TEXT NULL,
                        ""AffiliationPl"" TEXT NULL, ""AffiliationEn"" TEXT NULL, ""AffiliationPt"" TEXT NULL,
                        ""RolePl"" TEXT NULL, ""RoleEn"" TEXT NULL, ""RolePt"" TEXT NULL,
                        ""RegionPl"" TEXT NULL, ""RegionEn"" TEXT NULL, ""RegionPt"" TEXT NULL,
                        ""CategoryPl"" TEXT NOT NULL, ""CategoryEn"" TEXT NOT NULL, ""CategoryPt"" TEXT NOT NULL,
                        ""TypePl"" TEXT NULL, ""TypeEn"" TEXT NULL, ""TypePt"" TEXT NULL,
                        ""DescriptionPl"" TEXT NULL, ""DescriptionEn"" TEXT NULL, ""DescriptionPt"" TEXT NULL,
                        ""OccurrencePl"" TEXT NULL, ""OccurrenceEn"" TEXT NULL, ""OccurrencePt"" TEXT NULL,
                        ""VulnerabilitiesPl"" TEXT NULL, ""VulnerabilitiesEn"" TEXT NULL, ""VulnerabilitiesPt"" TEXT NULL,
                        ""ProtectionPl"" TEXT NULL, ""ProtectionEn"" TEXT NULL, ""ProtectionPt"" TEXT NULL,
                        ""EffectsPl"" TEXT NULL, ""EffectsEn"" TEXT NULL, ""EffectsPt"" TEXT NULL,
                        ""ImageUrl"" TEXT NULL,
                        ""Weight"" REAL NULL,
                        ""Price"" INTEGER NULL
                    );
                    CREATE INDEX IF NOT EXISTS ""IX_CodexEntries_Kind"" ON ""CodexEntries"" (""Kind"");");
                EnsureCodexColumns(db);
            }

            if (env.IsDevelopment())
            {
                app.UseDeveloperExceptionPage();
            }

            // Enable middleware to serve generated Swagger as JSON endpoint.
            app.UseSwagger();


            // Enable middleware to serve swagger ui
            app.UseSwaggerUI(c =>
            {
                c.SwaggerEndpoint("/swagger/v1/swagger.json", "Witcher API");
            });

            app.UseRouting();

            app.UseCors("CodexFrontend");

            app.UseAuthorization();

            app.UseEndpoints(endpoints =>
            {
                endpoints.MapControllers();
            });
        }

        private static void EnsureCodexColumns(WitcherDbContext db)
        {
            var columns = new[]
            {
                "AliasPl", "AliasEn", "AliasPt",
                "RacePl", "RaceEn", "RacePt",
                "AffiliationPl", "AffiliationEn", "AffiliationPt",
                "RolePl", "RoleEn", "RolePt",
                "RegionPl", "RegionEn", "RegionPt"
            };
            var connection = db.Database.GetDbConnection();
            var closeConnection = connection.State != ConnectionState.Open;
            if (closeConnection)
            {
                connection.Open();
            }

            try
            {
                foreach (var column in columns)
                {
                    var exists = false;
                    using (var command = connection.CreateCommand())
                    {
                        command.CommandText = "PRAGMA table_info(\"CodexEntries\");";
                        using (var reader = command.ExecuteReader())
                        {
                            while (reader.Read())
                            {
                                if (string.Equals(reader.GetString(1), column, StringComparison.OrdinalIgnoreCase))
                                {
                                    exists = true;
                                    break;
                                }
                            }
                        }
                    }

                    if (!exists)
                    {
                        db.Database.ExecuteSqlRaw($"ALTER TABLE \"CodexEntries\" ADD COLUMN \"{column}\" TEXT NULL;");
                    }
                }
            }
            finally
            {
                if (closeConnection)
                {
                    connection.Close();
                }
            }
        }
    }
}
