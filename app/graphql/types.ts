import { NextRequest } from 'next/server'; // Usa i tipi corretti per Next.js 13+
import { ObjectId } from 'mongodb';
import { GraphQLScalarType, Kind, ValueNode } from "graphql";
import type { OLIMANAGER_TOKEN } from '@/app/lib/auth'
import { getToken } from "next-auth/jwt"
import { RedisPubSub } from 'graphql-redis-subscriptions';
import { bearerToken, findApiToken, type ApiTokenContext } from '@/app/lib/apiToken'
import { getApiTokensCollection, getUsersCollection } from '@/app/lib/mongodb'

export type Context = {
  req?: NextRequest // Optional for WebSocket connections
  user_id?: ObjectId
  email?: string
  pubsub?: RedisPubSub
  isAdmin?: boolean
  isSupervisor?: boolean
  /** Set when the request authenticated with a personal API token instead of the session cookie. */
  apiToken?: ApiTokenContext
}

export async function get_context({ req, user_id, email, pubsub, isAdmin, isSupervisor }: {
  req?: NextRequest,
  user_id?: ObjectId,
  email?: string,
  pubsub?: RedisPubSub
  isAdmin?: boolean
  isSupervisor?: boolean
}): Promise<Context> {
  let authenticated_user_id = user_id;
  let authenticated_email = email;

  let apiToken: ApiTokenContext | undefined
  if (req) {
    // An Authorization header replaces the session cookie: an invalid or
    // expired token leaves the request anonymous (docs/api-token.md).
    const bearer = bearerToken(req.headers.get('authorization'))
    if (bearer !== null) {
      const found = bearer ? await findApiToken(await getApiTokensCollection(), bearer) : null
      const user = found ? await (await getUsersCollection()).findOne({ _id: found.userId }, { projection: { email: 1 } }) : null
      if (found && user) {
        authenticated_user_id = found.userId
        authenticated_email = user.email
        apiToken = { _id: found._id, readOnly: found.readOnly }
      }
    } else {
      const token = await getToken({ req }) as OLIMANAGER_TOKEN | undefined;
      if (token?.user_id) {
        authenticated_user_id = new ObjectId(token.user_id);
        authenticated_email = token.email ?? undefined;
      }
    }
  }

  return {
    req,
    user_id: authenticated_user_id ? new ObjectId(authenticated_user_id) : undefined,
    email: authenticated_email,
    pubsub,
    isAdmin,
    isSupervisor,
    apiToken,
  };
}

export const Timestamp = new GraphQLScalarType({
  name: "Timestamp",
  description: "A custom scalar for timestamps",
  
  parseValue(value: unknown): Date | null {
    if (typeof value === "number") return new Date(value); // Se è un numero, lo converte in Date
    if (typeof value === "string") return new Date(value); // Se è una stringa ISO, lo converte in Date
    return null; // Se non è un valore valido, ritorna null
  },

  serialize(value: unknown): string | null {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string') return value; // già stringa ISO (es. dopo Redis)
    if (typeof value === 'number') return new Date(value).toISOString();
    return null;
  },

  parseLiteral(ast: ValueNode): Date | null {
    if (ast.kind === Kind.INT || ast.kind === Kind.FLOAT) {
      return new Date(parseInt(ast.value, 10)); // Converte un numero in Date
    }
    if (ast.kind === Kind.STRING) {
      return new Date(ast.value); // Converte una stringa ISO in Date
    }
    return null; // Se il tipo non è supportato, ritorna null
  }
});

export const ObjectIdType = new GraphQLScalarType({
  name: "ObjectId",
  description: "A custom scalar for MongoDB ObjectID",
  
  parseValue(value: unknown): ObjectId {
    switch(typeof value) {
      case "string":
        return new ObjectId(value); // Converte in ObjectId
      case "object":
        if (value instanceof ObjectId) return value; // Se è già un ObjectId, lo ritorna
      default:
        throw new Error("ObjectId must be a 24 digit hex string or a 12 byte Buffer");
    }
  },

  serialize(value: unknown): string {
    if (value instanceof ObjectId) return value.toString();
    if (typeof value === 'string') return value; // già stringa (es. dopo Redis)
    throw new Error("ObjectId expected");
  },

  parseLiteral(ast: ValueNode): ObjectId {
    if (ast.kind === Kind.STRING) {
      return new ObjectId(ast.value); // Converte in ObjectId
    }
    throw new Error("ObjectId must be a 24 digit hex string");
  }
});

export const DataType = new GraphQLScalarType({
  name: "Data",
  description: "Record<string, string>",

  parseValue(value: unknown): Record<string, string> {
    if (typeof value === "object" && value !== null) {
      return Object.fromEntries(
        Object.entries(value).map(([key, val]) => [key, String(val)])
      );
    }
    throw new Error("Data must be an object with string values")
  },

  serialize(value: unknown): Record<string, string> {
    if (typeof value === "object" && value !== null) {
      return Object.fromEntries(
        Object.entries(value).map(([key, val]) => [key, String(val)])
      );
    }
    throw new Error("Data must be an object with string values");
  },

  parseLiteral(ast: ValueNode): Record<string, string> {
    if (ast.kind === Kind.OBJECT) {
      const result: Record<string, string> = {};
      ast.fields.forEach((field) => {
        if (field.value.kind === Kind.STRING) {
          result[field.name.value] = field.value.value;
        }
      });
      return result;
    }
    throw new Error("Data must be an object with string values");
  }
});
