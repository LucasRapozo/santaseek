import type * as Party from "partykit/server";
import type { HealthResponse } from "../shared/types";

export default class SantaSeekServer implements Party.Server {
  constructor(readonly room: Party.Room) {}

  onRequest(req: Party.Request): Response {
    if (req.method === "GET") {
      const payload: HealthResponse = {
        ok: true,
        service: "santaseek-party",
        room: this.room.id,
      };
      return Response.json(payload);
    }
    return new Response("Method Not Allowed", { status: 405 });
  }
}

SantaSeekServer satisfies Party.Worker;
