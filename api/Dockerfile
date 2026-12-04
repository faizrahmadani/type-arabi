# syntax=docker/dockerfile:1

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY TypeArabi.Api/TypeArabi.Api.csproj TypeArabi.Api/
RUN dotnet restore TypeArabi.Api/TypeArabi.Api.csproj
COPY . .
RUN dotnet publish TypeArabi.Api/TypeArabi.Api.csproj \
    -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
USER $APP_UID
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "TypeArabi.Api.dll"]
