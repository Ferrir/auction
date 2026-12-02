namespace Auction.Core.Tests.ValueObjects;

using Auction.Core.ValueObjects;
using FluentAssertions;
using Xunit;

public class MoneyTests
{
    [Fact]
    public void Create_ValidAmount_ReturnsMoney()
    {
        var money = Money.Create(100.50m);

        money.Amount.Should().Be(100.50m);
        money.Currency.Should().Be("BRL");
    }

    [Fact]
    public void Create_NegativeAmount_Throws()
    {
        var act = () => Money.Create(-10);

        act.Should().Throw<ArgumentException>()
            .WithMessage("*Amount cannot be negative*");
    }

    [Fact]
    public void Create_RoundsTo4DecimalPlaces()
    {
        var money = Money.Create(100.123456m);

        money.Amount.Should().Be(100.1235m);
    }

    [Fact]
    public void Add_SameCurrency_ReturnsSum()
    {
        var m1 = Money.Create(100);
        var m2 = Money.Create(50);

        var result = m1.Add(m2);

        result.Amount.Should().Be(150);
    }

    [Fact]
    public void Add_DifferentCurrency_Throws()
    {
        var m1 = Money.Create(100, "BRL");
        var m2 = Money.Create(50, "USD");

        var act = () => m1.Add(m2);

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*Cannot add BRL and USD*");
    }

    [Fact]
    public void Subtract_SameCurrency_ReturnsDifference()
    {
        var m1 = Money.Create(100);
        var m2 = Money.Create(30);

        var result = m1.Subtract(m2);

        result.Amount.Should().Be(70);
    }

    [Fact]
    public void Multiply_ValidFactor_ReturnsProduct()
    {
        var money = Money.Create(100);

        var result = money.Multiply(1.5m);

        result.Amount.Should().Be(150);
    }

    [Fact]
    public void CompareTo_Greater_ReturnsPositive()
    {
        var m1 = Money.Create(100);
        var m2 = Money.Create(50);

        m1.CompareTo(m2).Should().BePositive();
    }

    [Fact]
    public void CompareTo_Less_ReturnsNegative()
    {
        var m1 = Money.Create(50);
        var m2 = Money.Create(100);

        m1.CompareTo(m2).Should().BeNegative();
    }

    [Fact]
    public void Operators_WorkCorrectly()
    {
        var m1 = Money.Create(100);
        var m2 = Money.Create(50);

        (m1 > m2).Should().BeTrue();
        (m1 < m2).Should().BeFalse();
        (m1 >= m2).Should().BeTrue();
        (m1 <= m2).Should().BeFalse();
    }

    [Fact]
    public void ImplicitConversion_FromDecimal_Works()
    {
        Money money = 100.50m;

        money.Amount.Should().Be(100.50m);
    }

    [Fact]
    public void ImplicitConversion_ToDecimal_Works()
    {
        Money money = Money.Create(100.50m);

        decimal amount = money;

        amount.Should().Be(100.50m);
    }

    [Fact]
    public void Zero_ReturnsZeroMoney()
    {
        var zero = Money.Zero;

        zero.Amount.Should().Be(0);
    }

    [Fact]
    public void ToString_ReturnsFormattedString()
    {
        var money = Money.Create(1234.56m);

        money.ToString().Should().Be("1,234.56 BRL");
    }
}