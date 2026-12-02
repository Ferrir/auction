import { Routes } from '@angular/router';
import { authGuard, guestGuard, sellerGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/auctions',
    pathMatch: 'full'
  },
  {
    path: 'auctions',
    loadComponent: () => import('./features/auctions/components/auction-list/auction-list.component')
      .then(m => m.AuctionListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'auctions/create',
    loadComponent: () => import('./features/auctions/components/create-auction/create-auction.component')
      .then(m => m.CreateAuctionComponent),
    canActivate: [authGuard, sellerGuard]
  },
  {
    path: 'auctions/:id',
    loadComponent: () => import('./features/auctions/components/auction-detail/auction-detail.component')
      .then(m => m.AuctionDetailComponent),
    canActivate: [authGuard]
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component')
      .then(m => m.LoginComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component')
      .then(m => m.RegisterComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile.component')
      .then(m => m.ProfileComponent),
    canActivate: [authGuard]
  },
  {
    path: 'my-auctions',
    loadComponent: () => import('./features/auctions/my-auctions/my-auctions.component')
      .then(m => m.MyAuctionsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'my-bids',
    loadComponent: () => import('./features/auctions/my-bids/my-bids.component')
      .then(m => m.MyBidsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./shared/pages/forbidden/forbidden.component')
      .then(m => m.ForbiddenComponent)
  },
  {
    path: 'not-found',
    loadComponent: () => import('./shared/pages/not-found/not-found.component')
      .then(m => m.NotFoundComponent)
  },
  {
    path: '**',
    redirectTo: '/not-found'
  }
];