import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const IMG = (id: number) => `https://picsum.photos/seed/campus${id}/600/400`;

async function main() {
  await prisma.claim.deleteMany();
  await prisma.item.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash("demo1234", 10);
  const users = await Promise.all(
    [
      ["Aisha Khan", "aisha@college.edu"],
      ["Rohan Mehta", "rohan@college.edu"],
      ["Priya Nair", "priya@college.edu"],
      ["Dev Patel", "dev@college.edu"],
      ["Sara Ali", "sara@college.edu"],
    ].map(([name, email]) =>
      prisma.user.create({ data: { name, email, password } })
    )
  );

  const items = [
    { type: "LOST" as const, title: "Black leather wallet", description: "Brown leather bifold with college ID and metro card inside", category: "Wallet", location: "Main Library 2nd floor", daysAgo: 2, user: 0, img: 1 },
    { type: "FOUND" as const, title: "Brown wallet near library", description: "Found bifold wallet with cards, no cash", category: "Wallet", location: "Library reading hall", daysAgo: 1, user: 1, img: 2 },
    { type: "LOST" as const, title: "Student ID card", description: "Blue lanyard, name Aisha, CS department", category: "ID Card", location: "Cafeteria exit", daysAgo: 3, user: 0, img: 3 },
    { type: "FOUND" as const, title: "ID on blue lanyard", description: "CS dept student ID found after lunch rush", category: "ID Card", location: "Student cafeteria", daysAgo: 2, user: 2, img: 4 },
    { type: "LOST" as const, title: "AirPods Pro case", description: "White case only, sticker of cat on back", category: "Electronics", location: "Sports complex gym", daysAgo: 4, user: 3, img: 5 },
    { type: "FOUND" as const, title: "White earbud case with cat sticker", description: "Found near gym lockers", category: "Electronics", location: "Gym locker area", daysAgo: 3, user: 4, img: 6 },
    { type: "LOST" as const, title: "Hostel room keys", description: "3 keys on red keychain, Block B", category: "Keys", location: "Block B courtyard", daysAgo: 1, user: 1, img: 7 },
    { type: "FOUND" as const, title: "Red keychain with 3 keys", description: "Handed to security, Block B keys", category: "Keys", location: "Block B security desk", daysAgo: 0, user: 2, img: 8 },
    { type: "LOST" as const, title: "Navy backpack", description: "North Face, laptop sleeve, water bottle pocket", category: "Bag", location: "Lecture Hall A", daysAgo: 5, user: 4, img: 9 },
    { type: "FOUND" as const, title: "Navy North Face backpack", description: "Left under seat after morning lecture", category: "Bag", location: "Hall A row 12", daysAgo: 4, user: 3, img: 10 },
    { type: "LOST" as const, title: "Scientific calculator", description: "Casio fx-991, initials RP on back", category: "Electronics", location: "Exam hall 3", daysAgo: 6, user: 2, img: 11 },
    { type: "FOUND" as const, title: "Casio calculator", description: "fx-991 with initials RP", category: "Electronics", location: "Exam hall lobby", daysAgo: 5, user: 1, img: 12 },
    { type: "LOST" as const, title: "Sunglasses", description: "Ray-Ban style aviators in black case", category: "Other", location: "Parking lot P2", daysAgo: 2, user: 3, img: 13 },
    { type: "FOUND" as const, title: "Black aviator sunglasses", description: "In case, found on bench P2", category: "Other", location: "Parking P2 bench", daysAgo: 1, user: 0, img: 14 },
    { type: "FOUND" as const, title: "Umbrella — green", description: "Compact green umbrella, no label", category: "Other", location: "Admin building", daysAgo: 7, user: 4, img: 15 },
  ];

  const now = Date.now();
  for (const it of items) {
    await prisma.item.create({
      data: {
        type: it.type,
        title: it.title,
        description: it.description,
        category: it.category,
        location: it.location,
        eventDate: new Date(now - it.daysAgo * 86400000),
        imageUrl: IMG(it.img),
        posterId: users[it.user].id,
      },
    });
  }

  console.log("Seeded", users.length, "users and", items.length, "items");
  console.log("Demo login: aisha@college.edu / demo1234");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
