import type { Request, Response, NextFunction } from "express";

export function requireApiKey(secret: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const provided = req.header("x-api-key");
    if (!provided || provided !== secret) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    next();
  };
}
