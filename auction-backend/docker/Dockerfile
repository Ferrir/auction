# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/Auction.Api/Auction.Api.csproj", "Auction.Api/"]
COPY ["src/Auction.Core/Auction.Core.csproj", "Auction.Core/"]
COPY ["src/Auction.Infrastructure/Auction.Infrastructure.csproj", "Auction.Infrastructure/"]
COPY ["Auction.sln", "."]
COPY ["Directory.Build.props", "."]
COPY ["global.json", "."]

RUN dotnet restore "Auction.Api/Auction.Api.csproj"

COPY . .
WORKDIR "/src/Auction.Api"
RUN dotnet build -c Release -o /app/build

# Publish stage
FROM build AS publish
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 80

ENV ASPNETCORE_ENVIRONMENT=Production
ENV DOTNET_GCServer=1
ENV DOTNET_GCConcurrent=1

COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Auction.Api.dll"]