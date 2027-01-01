// Five-star reviews from Show Choir's Google listing, for the choir pages.
// Long ones are shortened by cutting only (… marks a cut inside a quote), so
// the words are still the reviewer's own. There's one listing for all the
// choirs, so most don't say which choir they're about: the page mustn't
// suggest they do. Only add reviews that really gave five stars.

export type GoogleReview = { quote: string; name: string };

// By town, as choirName() gives it. A choir that isn't here shows none
// (Walton is new, so nobody has reviewed it yet)
const REVIEWS: { [town: string]: GoogleReview[] } = {
  Banstead: [
    {
      quote:
        "I have formed amazing friendships … and every session have left with a smile and renewed energy.",
      name: "Julie B.",
    },
    {
      quote: "It lifts the spirit and feeds the soul. I absolutely love it!",
      name: "Linda L.",
    },
  ],
  Cobham: [
    {
      quote:
        "I really love Show Choir. Singing show time musicals is so uplifting.",
      name: "Christine B.",
    },
    {
      quote:
        "There is a certain magic in Show Choir. … A very special part of my life.",
      name: "Ian W.",
    },
  ],
  Dorking: [
    {
      quote:
        "When my wife and I joined 11 years ago we never expected to be singing in Theatres throughout Surrey, at Disneyland Paris, The Edinburgh Fringe …",
      name: "Jeff W.",
    },
    {
      quote:
        "Fun, friendship, outings, coffee and chats, and we get to sing too.",
      name: "Joan H.",
    },
    { quote: "This is our wonderful family!", name: "Sam S." },
  ],
  Leatherhead: [
    {
      quote:
        "Going to sing with the lovely Leatherhead singers always cheers me up. Lots of fun and they sound amazing.",
      name: "Farel G.",
    },
    {
      quote:
        "I can honestly say it is now an important part of my life! I love being part of the Show Choir 'family'.",
      name: "Abigail G.",
    },
  ],
  "West Byfleet": [
    {
      quote:
        "I have made loads of lovely new friends, singing in the shows is great fun and has really boosted my confidence!!",
      name: "Bernadette S.",
    },
    {
      quote: "Show Choir is fantastic fun. It really makes my day.",
      name: "Sally E.",
    },
    {
      quote:
        "You always feel better about life after choir than you did going in!",
      name: "Patrick B.",
    },
  ],
};

export const googleReviews = (town: string) => REVIEWS[town] ?? [];
