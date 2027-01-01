import { io as connect } from 'socket.io-client';
import { nextEvent, startTestServer, type TestServer } from './helpers/test-server.js';

interface Item {
  sizeId: number;
  quantity: number;
  addOnIds?: number[];
  [field: string]: unknown;
}

describe('Orders', () => {
  let server: TestServer;
  let tokens: Record<'admin' | 'cashier' | 'kitchen', string>;
  let tables: { id: number; qrToken: string }[];
  let burger: { id: number; sizes: { id: number }[]; addOns: { id: number }[] };

  beforeAll(async () => {
    server = await startTestServer();
    tokens = {
      admin: await server.login('admin'),
      cashier: await server.login('cashier'),
      kitchen: await server.login('kitchen'),
    };
    tables = (await server.request('GET', '/admin/tables', { token: tokens.admin })).data;
    const { data: menu } = await server.request('GET', '/menu');
    burger = menu
      .flatMap((category: { products: object[] }) => category.products)
      .find(({ name }: { name: string }) => name === 'بركر لحم');
  });

  afterAll(() => server?.stop());

  const order = (table: { qrToken: string }, items: Item[]) =>
    server.request('POST', `/customer/tables/${table.qrToken}/orders`, { body: { items } });

  const openSession = (table: { id: number }) =>
    server.request('POST', '/sessions', { token: tokens.cashier, body: { tableId: table.id } });

  const closeSession = (id: number) =>
    server.request('POST', `/sessions/${id}/close`, { token: tokens.cashier });

  const setStatus = async (id: number, status: string, token: string) =>
    (await server.request('PATCH', `/orders/${id}/status`, { token, body: { status } })).status;

  const oneBurger = (): Item[] => [{ sizeId: burger.sizes[0].id, quantity: 1 }];

  it('takes an order from the table to the kitchen and the bill', async () => {
    const [table] = tables;
    expect((await order(table, oneBurger())).status).toBe(409); // the table is still closed

    const { data: session } = await openSession(table);
    expect((await openSession(table)).status).toBe(409); // only one open session per table

    const kitchen = connect(server.url, { auth: { token: tokens.kitchen } });
    const neighbour = connect(server.url, { auth: { qrToken: tables[1].qrToken } });
    const neighbourEvents: string[] = [];
    neighbour.onAny((event) => neighbourEvents.push(event));
    await Promise.all([nextEvent(kitchen, 'connect'), nextEvent(neighbour, 'connect')]);

    const received = nextEvent(kitchen, 'order:created');
    const addOnIds = burger.addOns.map((addOn) => addOn.id);
    const created = await order(table, [{ sizeId: burger.sizes[0].id, quantity: 2, addOnIds }]);
    expect(created.status).toBe(201);
    expect(created.data.total).toBe((6000 + 1000 + 1500) * 2);
    expect(await received).toEqual(created.data);

    const { id } = created.data;
    expect((await closeSession(session.id)).status).toBe(409); // an order is unfinished
    expect(await setStatus(id, 'SERVED', tokens.cashier)).toBe(409); // no skipping steps
    expect(await setStatus(id, 'PREPARING', tokens.cashier)).toBe(403);
    expect(await setStatus(id, 'PREPARING', tokens.kitchen)).toBe(200);
    expect(await setStatus(id, 'READY', tokens.kitchen)).toBe(200);
    expect(await setStatus(id, 'SERVED', tokens.cashier)).toBe(200);

    const second = await order(table, oneBurger());
    expect(await setStatus(second.data.id, 'CANCELLED', tokens.cashier)).toBe(200);

    const closed = await closeSession(session.id);
    expect(closed.status).toBe(200);
    expect(closed.data.total).toBe(17000); // cancelled orders are not billed
    expect((await order(table, oneBurger())).status).toBe(409);

    const view = await server.request('GET', `/customer/tables/${table.qrToken}`);
    expect(view.data.orders).toEqual([]); // the next customer does not see old orders

    expect(neighbourEvents).toEqual([]);
    kitchen.close();
    neighbour.close();
  });

  it('does not let the customer choose prices or unavailable items', async () => {
    const table = tables[2];
    await openSession(table);

    const [item] = oneBurger();
    const cheap = await order(table, [{ ...item, unitPrice: 1, price: 1 }]);
    expect(cheap.data.total).toBe(6000);

    expect((await order(table, [{ ...item, quantity: -1 }])).status).toBe(400);
    expect((await order(table, [])).status).toBe(400);
    expect((await order(table, [[]] as never)).status).toBe(400);
    expect((await order(table, [{ ...item, addOnIds: [9999] }])).status).toBe(409);
    expect((await order({ qrToken: 'x'.repeat(22) }, oneBurger())).status).toBe(404);

    const setAvailable = (isAvailable: boolean) =>
      server.request('PATCH', `/admin/products/${burger.id}`, {
        token: tokens.admin,
        body: { isAvailable },
      });
    await setAvailable(false);
    expect((await order(table, oneBurger())).status).toBe(409);
    await setAvailable(true);
  });

  it('limits ordering per table', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await order(tables[3], oneBurger())).status);
    expect(statuses.at(-1)).toBe(429);
    expect((await order(tables[4], oneBurger())).status).toBe(409); // other tables are unaffected
  });

  it('pages the long lists', async () => {
    const list = (query: string) =>
      server.request('GET', `/orders?${query}`, { token: tokens.cashier });
    const { data: cancelled } = await list('status=CANCELLED');
    expect(cancelled).toHaveLength(1);
    expect((await list('status=CANCELLED&page=2')).data).toEqual([]);
    expect((await list('limit=101')).status).toBe(400);
  });
});
