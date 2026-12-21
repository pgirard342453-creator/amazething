import {sqliteTable,text,integer,index} from "drizzle-orm/sqlite-core";
export const duels=sqliteTable("duels",{
  code:text("code").primaryKey().notNull(),
  rev:integer("rev").notNull(),
  state:text("state").notNull(),
  expiry:integer("expiry").notNull()
},t=>[index("duels_expiry").on(t.expiry)]);
