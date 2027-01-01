import { io as connect } from 'socket.io-client';
import { nextEvent, startTestServer, type TestServer } from './helpers/test-server.js';

interface Size {
  id?: number;
  name: string;
  price: number;
  sortOrder?: number;
}

describe('Administration', () => {
  let server: TestServer;
  let admin: string;
  let cashier: string;

  beforeAll(async () => {
    server = await startTestServer();
    admin = await server.login('admin');
    cashier = await server.login('cashier');
  });

  afterAll(() => server?.stop());

  const asAdmin = (method: string, path: string, body?: unknown) =>
    server.request(method, `/admin${path}`, { token: admin, body });

  it('reports the health of the database', async () => {
    const health = await server.request('GET', '/health');
    expect(health).toEqual({ status: 200, success: true, data: { status: 'ok' } });
  });

  it('can run the seed again without changing anything', async () => {
    const snapshot = async () => ({
      tables: await server.prisma.table.findMany({ orderBy: { id: 'asc' } }),
      users: await server.prisma.user.findMany({ orderBy: { id: 'asc' } }),
      products: await server.prisma.product.count(),
      sizes: await server.prisma.productSize.count(),
    });
    const first = await snapshot();
    expect(first.tables).toHaveLength(10);
    await server.seed();
    expect(await snapshot()).toEqual(first);
  });

  it('opens admin routes to admins only', async () => {
    expect((await server.request('GET', '/admin/users')).status).toBe(401);
    expect((await server.request('GET', '/admin/users', { token: cashier })).status).toBe(403);
    expect((await server.request('GET', '/tables')).status).toBe(401);
    expect((await server.request('GET', '/tables', { token: 'broken' })).status).toBe(401);

    const { data: cashierTables } = await server.request('GET', '/tables', { token: cashier });
    for (const table of cashierTables) expect(table).not.toHaveProperty('qrToken');
  });

  it('cuts off a disabled user at once', async () => {
    const body = { name: 'تجربة', username: 'temp', password: 'test-password', role: 'KITCHEN' };
    const { data: user } = await asAdmin('POST', '/users', body);
    expect(user).not.toHaveProperty('passwordHash');
    const token = await server.login('temp');
    const socket = connect(server.url, { auth: { token }, reconnection: false });
    await nextEvent(socket, 'connect');

    const disconnected = nextEvent(socket, 'disconnect');
    await asAdmin('PATCH', `/users/${user.id}`, { isActive: false });
    await disconnected;
    expect((await server.request('GET', '/auth/me', { token })).status).toBe(401);
  });

  it('saves the sizes of a product together and protects used items', async () => {
    const { data: category } = await asAdmin('POST', '/categories', { name: 'حلويات' });
    expect((await asAdmin('POST', '/categories', { name: 'حلويات' })).status).toBe(409);

    const base = { categoryId: category.id, name: 'كنافة' };
    expect((await asAdmin('POST', '/products', { ...base, sizes: [] })).status).toBe(400);
    const sizes = [{ name: 'عادي', price: 4000 }];
    const { data: product } = await asAdmin('POST', '/products', { ...base, sizes });

    const saveSizes = (list: Size[]) =>
      asAdmin('PATCH', `/products/${product.id}`, { sizes: list });
    const pricesOf = (saved: { sizes: Size[] }) =>
      Object.fromEntries(saved.sizes.map(({ name, price }) => [name, price]));
    const { id } = product.sizes[0];
    const large = { name: 'كبير', price: 6000, sortOrder: 1 };

    expect((await saveSizes([])).status).toBe(400); // the last size cannot be removed
    const edited = await saveSizes([{ id, name: 'صغير', price: 3000 }, large]);
    expect(pricesOf(edited.data)).toEqual({ صغير: 3000, كبير: 6000 });
    expect(edited.data.sizes[0].id).toBe(id); // an edited size keeps its id

    // A failed save changes nothing.
    expect((await saveSizes([{ id, name: 'وسط', price: 1 }, large, large])).status).toBe(409);
    const { data: products } = await asAdmin('GET', '/products');
    const saved = products.find((item: { id: number }) => item.id === product.id);
    expect(pricesOf(saved)).toEqual({ صغير: 3000, كبير: 6000 });
    expect(pricesOf((await saveSizes([large])).data)).toEqual({ كبير: 6000 });

    const foreign = { id: products[0].sizes[0].id, name: 'مسروق', price: 1 };
    expect((await saveSizes([foreign])).status).toBe(404); // a size of another product

    expect((await asAdmin('DELETE', `/categories/${category.id}`)).status).toBe(409);
    expect((await asAdmin('DELETE', `/products/${product.id}`)).status).toBe(200);
    expect((await asAdmin('DELETE', `/categories/${category.id}`)).status).toBe(200);
    expect((await asAdmin('DELETE', `/categories/${category.id}`)).status).toBe(404);
  });

  it('turns off the old QR code when a new one is made', async () => {
    const { data: created } = await asAdmin('POST', '/tables', { number: 50 });
    expect(created.qrUrl).toBe(`http://localhost:5173/t/${created.qrToken}`);
    const { data: renewed } = await asAdmin('POST', `/tables/${created.id}/renew-qr`);

    const statusOf = async (token: string) =>
      (await server.request('GET', `/customer/tables/${token}`)).status;
    expect(await statusOf(created.qrToken)).toBe(404);
    expect(await statusOf(renewed.qrToken)).toBe(200);
  });

  it('answers bad input with a clear error', async () => {
    const broken = await fetch(`${server.url}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{broken',
    });
    expect(broken.status).toBe(400);
    expect(await broken.json()).toEqual({ success: false, message: 'الطلب غير صالح' });

    const missing = await server.request('GET', '/nothing');
    expect(missing).toEqual({ status: 404, success: false, message: 'المسار غير موجود' });

    expect((await asAdmin('PATCH', '/tables/abc', { number: 1 })).status).toBe(400);
    expect((await asAdmin('PATCH', '/tables/1', {})).status).toBe(400);
    expect((await asAdmin('PATCH', '/tables/1', { number: null })).status).toBe(400);
    expect((await asAdmin('POST', '/categories', [])).status).toBe(400);
  });

  it('limits failed logins', async () => {
    const body = { username: 'admin', password: 'wrong' };
    const attempt = async () => (await server.request('POST', '/auth/login', { body })).status;
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push(await attempt());
    expect(statuses[0]).toBe(401);
    expect(statuses.at(-1)).toBe(429);
  });
});
