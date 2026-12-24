import { NextResponse } from 'next/server';

export const fail = (message: string, status: number, more: object = {}) => NextResponse.json({ message, ...more }, { status });

export const loggedOut = () => fail('로그인이 끝났어요. 다시 로그인해 주세요.', 401);

export const readBody = (request: Request): Promise<unknown> => request.json().catch(() => null);
