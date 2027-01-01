import { oneQuotePerChoir } from "@/src/lib/testimonials";

describe("Quotes for the home page", () => {
  it("takes the first from each choir that has any, in Contentful's order", () => {
    expect(
      oneQuotePerChoir([
        { location: "Show Choir Dorking", order: 2, testimonials: "Joy! - Al" },
        {
          location: "Show Choir Banstead",
          order: 1,
          testimonials: "Lovely - Sue\nSecond - Bob",
        },
        { location: "Show Choir Cobham", order: 3 },
      ])
    ).toEqual([
      { quote: "Lovely", name: "Sue", town: "Banstead" },
      { quote: "Joy!", name: "Al", town: "Dorking" },
    ]);
  });
});
