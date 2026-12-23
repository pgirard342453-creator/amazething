import {sqliteTable,text,integer,index,primaryKey} from "drizzle-orm/sqlite-core";
export const duels=sqliteTable("duels",{
  code:text("code").primaryKey().notNull(),
  rev:integer("rev").notNull(),
  state:text("state").notNull(),
  expiry:integer("expiry").notNull(),
  host:text("host"),
  guest:text("guest")
},t=>[index("duels_expiry").on(t.expiry),index("duels_host").on(t.host),index("duels_guest").on(t.guest)]);

export const saves=sqliteTable("hot_seat_saves",{
  owner:text("owner").notNull(),
  id:text("id").notNull(),
  rev:integer("rev").notNull(),
  updated:integer("updated").notNull(),
  state:text("state").notNull()
},t=>[primaryKey({columns:[t.owner,t.id]})]);

export const soloProgress=sqliteTable("solo_progress",{
  owner:text("owner").notNull(),
  level:integer("level").notNull(),
  stars:integer("stars").notNull(),
  record:integer("record"),
  attempt:text("attempt").notNull(),
  stamp:integer("stamp").notNull()
},t=>[primaryKey({columns:[t.owner,t.level]})]);
