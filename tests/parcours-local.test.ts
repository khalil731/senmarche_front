import { expect, it, vi } from 'vitest';
import { codes, normaliser } from '@/features/admin/permissions';
import { ROLES_ADMIN } from '@/features/auth/roles';
import { montantEligible } from '@/features/promos/selection';
import { periode } from '@/features/admin/periode';
import type { Prisma } from '@/generated/prisma/client';
it('distingue les périodes et les montants produits', () => {
  expect(periode({ periode: 'mois', debut: '2024-02-24' }).lt.toISOString()).toBe(
    '2024-03-01T00:00:00.000Z',
  );
  expect(() => periode({ periode: 'periode', debut: '2026-12-30', fin: '2026-12-01' })).toThrow();
  const panier = [
    { product: { id: 'a', price: 500 }, quantity: 3 },
    { product: { id: 'b', price: 300 }, quantity: 2 },
  ];
  expect(montantEligible(panier, ['a'])).toBe(1500);
  expect(montantEligible(panier, ['x'])).toBe(0);
  expect(montantEligible(panier, [])).toBe(2100);
});
it.runIf(process.env.TEST_PARCOURS_LOCAL === '1')(
  'contrôle les droits, les fiches, les commandes et la livraison dans une transaction annulée',
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    const { prisma } = await import('@/lib/prisma');
    const fin = new Error('rollback');
    try {
      await prisma.$transaction(
        async (tx) => {
          const compte = await tx.user.create({ data: { roles: ['CLIENT'] } });
          const agent = await tx.user.create({ data: { roles: ['CLIENT', 'AGENT'] } });
          const admin = await tx.user.create({ data: { roles: ['CLIENT', 'SUPER_ADMIN'] } });
          const livreur = await tx.user.create({ data: { roles: ['CLIENT', 'LIVREUR'] } });
          let id = admin.id;
          vi.doMock('next/cache', () => ({ revalidatePath: vi.fn(), io: vi.fn() }));
          vi.doMock('@/i18n/navigation', () => ({ redirect: vi.fn() }));
          vi.doMock('next/headers', () => ({ headers: async () => new Headers() }));
          vi.doMock('@/lib/auth', () => ({
            auth: { api: { getSession: async () => ({ user: { id } }) } },
          }));
          vi.doMock('@/lib/prisma', () => ({
            prisma: new Proxy(tx, {
              get: (t, k) =>
                k === '$transaction'
                  ? (f: ((tx: Prisma.TransactionClient) => unknown) | Promise<unknown>[]) =>
                      Array.isArray(f) ? Promise.all(f) : f(t)
                  : Reflect.get(t, k),
            }),
          }));
          const { verifierRole } = await import('@/features/auth/roles-serveur');
          const { changerRoles, basculerBlocage } =
            await import('@/features/admin/utilisateurs-action');
          const { creerProfil, supprimerProfil } = await import('@/features/admin/profil-action');
          const f = new FormData();
          f.set('nom', agent.id);
          f.append('actions', 'stock');
          expect(await creerProfil('', f)).toBe('Profil créé');
          expect(
            await changerRoles({ userId: agent.id, roles: ['CLIENT', 'AGENT'], profil: agent.id }),
          ).toMatchObject({ success: true });
          expect(await supprimerProfil('', f)).toContain('Réaffectez');
          const { enregistrerPlat } = await import('@/features/admin/plats-action');
          const { enregistrerProduit } = await import('@/features/admin/produits-action');
          const produit = await tx.product.findFirstOrThrow({ where: { slug: 'tomate' } });
          const plat = await tx.dish.findFirstOrThrow({ include: { ingredients: true } });
          const article = {
            ...produit,
            nameWo: produit.nameWo ?? undefined,
            description: produit.description ?? undefined,
            costPrice: produit.costPrice ?? undefined,
            compareAt: produit.compareAt ?? undefined,
            unitWeightG: produit.unitWeightG ?? undefined,
            partnerId: undefined,
            genderTarget: undefined,
          };
          const recette = {
            ...plat,
            nameWo: plat.nameWo ?? undefined,
            description: plat.description ?? undefined,
            ingredients: plat.ingredients.map((i) => ({
              ...i,
              qtyPerPerson: Number(i.qtyPerPerson),
            })),
          };
          expect(await enregistrerPlat(recette)).toMatchObject({ success: true });
          expect(await enregistrerProduit(article)).toMatchObject({ success: true });
          id = agent.id;
          for (const a of codes)
            expect((await verifierRole(ROLES_ADMIN, a)).autorise, a).toBe(
              normaliser(['stock']).includes(a),
            );
          expect(await enregistrerProduit(article)).toMatchObject({
            success: false,
            reason: 'forbidden',
          });
          expect(await enregistrerPlat(recette)).toMatchObject({
            success: false,
            reason: 'forbidden',
          });
          id = admin.id;
          expect(await basculerBlocage({ userId: agent.id, bloquer: true })).toMatchObject({
            success: true,
          });
          id = agent.id;
          expect((await verifierRole(ROLES_ADMIN, 'stock')).autorise).toBe(false);
          id = admin.id;
          await basculerBlocage({ userId: agent.id, bloquer: false });
          f.set('modifier', 'on');
          f.set('actions', 'statut');
          f.append('actions', 'affecter');
          expect(await creerProfil('', f)).toBe('Profil modifié');
          id = agent.id;
          const region = await tx.region.findFirstOrThrow();
          const adr = await tx.address.create({
            data: { userId: compte.id, regionId: region.id, district: 'Test' },
          });
          const order = await tx.order.create({
            data: {
              number: compte.id,
              customerId: compte.id,
              addressId: adr.id,
              status: 'PAYEE',
              subtotal: 10000,
              total: 10500,
              deliveryFee: 500,
              deliveryCode: '1234',
              expiresAt: new Date(),
              items: {
                create: {
                  productId: produit.id,
                  name: produit.name,
                  unitPrice: 10000,
                  quantity: 1,
                },
              },
            },
          });
          const orderId = order.id;
          const { changerStatutCommande, affecterLivreur } =
            await import('@/features/admin/commandes-action');
          expect(await changerStatutCommande({ orderId, statut: 'EN_PREPARATION' })).toMatchObject({
            success: true,
          });
          expect(await affecterLivreur({ orderId, courierId: compte.id })).toMatchObject({
            success: false,
          });
          expect(await affecterLivreur({ orderId, courierId: livreur.id })).toMatchObject({
            success: true,
          });
          expect(await changerStatutCommande({ orderId, statut: 'EN_LIVRAISON' })).toMatchObject({
            success: true,
          });
          const { confirmerLivraison } = await import('@/features/livreur/livraison-action');
          id = compte.id;
          expect(await confirmerLivraison({ orderId, code: '1234' })).toMatchObject({
            success: false,
          });
          id = livreur.id;
          expect(await confirmerLivraison({ orderId, code: '0000' })).toMatchObject({
            success: false,
          });
          expect(await confirmerLivraison({ orderId, code: '1234' })).toMatchObject({
            success: true,
          });
          expect(await confirmerLivraison({ orderId, code: '1234' })).toMatchObject({
            success: false,
          });
          id = compte.id;
          const { deposerAvis } = await import('@/features/catalog/avis-action');
          const avis = { productId: produit.id, rating: 4, comment: 'Commande de démonstration' };
          expect(await deposerAvis(avis)).toEqual({ success: true });
          expect(await deposerAvis({ ...avis, rating: 5 })).toEqual({ success: true });
          expect(await tx.review.count({ where: { productId: produit.id, userId: id } })).toBe(1);

          const { deposerReclamation } = await import('@/features/commandes/reclamation-action');
          const demande = {
            orderId,
            kind: 'ABIME',
            comment: 'Emballage endommagé pendant le transport.',
          };
          const reclamation = await deposerReclamation(demande);
          if (!reclamation.success) throw Error(reclamation.reason);
          expect(await deposerReclamation(demande)).toEqual({ success: false, reason: 'deja' });
          const { traiterReclamation } = await import('@/features/admin/reclamations-action');
          const decision = {
            claimId: reclamation.id,
            statut: 'ACCEPTEE',
            resolution: 'Réclamation validée',
          };
          expect(await traiterReclamation(decision)).toMatchObject({ success: false });
          const { enregistrerProfil } = await import('@/features/account/profile-action');
          expect(
            await enregistrerProfil({
              firstName: 'Awa',
              gender: 'F',
              locale: 'fr',
              preferredRegionId: region.id,
            }),
          ).toMatchObject({ success: true });
          const { enregistrerAdresse, definirAdresseParDefaut, supprimerAdresse } =
            await import('@/features/account/address-actions');
          const saisieAdresse = {
            label: 'Bureau',
            regionId: region.id,
            zoneId: null,
            district: 'Plateau',
            landmark: null,
            lat: null,
            lng: null,
            isDefault: false,
          };
          expect(await enregistrerAdresse(saisieAdresse)).toEqual({ success: true });
          const adresse = await tx.address.findFirstOrThrow({
            where: { userId: id, label: 'Bureau' },
          });
          expect(await definirAdresseParDefaut(adresse.id)).toEqual({ success: true });
          expect(await supprimerAdresse(adr.id)).toEqual({ success: false });
          expect(await supprimerAdresse(adresse.id)).toEqual({ success: true });
          const { envoyerDemandePartenaire } = await import('@/features/partners/demande-action');
          const partenaire = {
            type: 'BOUTIQUE',
            nom: 'Boutique test',
            telephone: '+221770000055',
            consentement: true,
          };
          expect(await envoyerDemandePartenaire(partenaire)).toEqual({
            success: true,
            etat: 'enregistree',
          });
          expect(await envoyerDemandePartenaire(partenaire)).toEqual({
            success: true,
            etat: 'deja-enregistree',
          });
          id = admin.id;
          expect(await traiterReclamation(decision)).toEqual({ success: true });
          const { publierEvenement } = await import('@/features/admin/profil-action');
          const annonce = new FormData();
          annonce.set('texte', 'Annonce transactionnelle de test');
          expect(await publierEvenement('', annonce)).toBe('Événement publié');
          const { modifierBareme, offrirPoints } = await import('@/features/admin/fidelite-action');
          const regles = new FormData();
          for (const [cle, valeur] of Object.entries({
            fcfaParPoint: '80',
            bonusPremiereCommande: '20',
            bonusAvis: '5',
            bonusParrainage: '30',
          }))
            regles.set(cle, valeur);
          expect(await modifierBareme('', regles)).toBe('Barème enregistré');
          expect(
            await offrirPoints({ userId: compte.id, points: 10, motif: 'Essai transactionnel' }),
          ).toEqual({ success: true });
          const { creerCompte } = await import('@/features/admin/utilisateurs-action');
          expect(
            await creerCompte({
              firstName: 'Awa',
              phone: '+221770000056',
              roles: ['CLIENT', 'LIVREUR'],
            }),
          ).toMatchObject({ success: true });
          expect(
            await creerCompte({
              firstName: 'Awa',
              phone: '+221770000057',
              roles: ['CLIENT', 'AGENT'],
              profil: agent.id,
            }),
          ).toMatchObject({ success: true });
          const { enregistrerPromo } = await import('@/features/admin/promotions-action');
          const promo = await enregistrerPromo({
            code: 'NAVIGATEUR-TEST',
            percentOff: 10,
            amountOff: null,
            minOrder: 0,
            maxUses: null,
            tierOnly: null,
            userId: null,
            startsAt: '2026-01-01T00:00:00Z',
            endsAt: '2027-01-01T00:00:00Z',
            active: true,
            productIds: [produit.id],
          });
          expect(promo.success).toBe(true);
          // La suppression du profil requiert de réaffecter aussi le nouveau compte.
          const nouveau = await tx.user.findUniqueOrThrow({ where: { phone: '+221770000057' } });
          expect(await changerRoles({ userId: nouveau.id, roles: ['CLIENT'] })).toMatchObject({
            success: true,
          });
          id = admin.id;
          expect(await changerRoles({ userId: agent.id, roles: ['CLIENT'] })).toMatchObject({
            success: true,
          });
          expect(await supprimerProfil('', f)).toBe('Profil supprimé');
          throw fin;
        },
        { timeout: 20000 },
      );
    } catch (e) {
      if (e !== fin) throw e;
    } finally {
      await prisma.$disconnect();
    }
  },
  25000,
);
