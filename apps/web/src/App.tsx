import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
// import { Analytics } from '@vercel/analytics/react';
import { Layout } from '@/components/Layout';
import { ProtectedRoute, PublicOnlyRoute, RoleRoute } from '@/components/guards';
import { Landing } from '@/pages/Landing';
import { NotFound } from '@/pages/NotFound';

// Lazyâ€‘load pages
const Login = lazy(() => import('@/pages/Login'));
const Signup = lazy(() => import('@/pages/Signup').then(m => ({ default: m.Signup })));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword').then(m => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('@/pages/ResetPassword').then(m => ({ default: m.ResetPassword })));
const Dashboard = lazy(() => import('@/pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Postings = lazy(() => import('@/pages/Postings').then(m => ({ default: m.Postings })));
const PostingDetail = lazy(() => import('@/pages/PostingDetail').then(m => ({ default: m.PostingDetail })));
const Applications = lazy(() => import('@/pages/Applications').then(m => ({ default: m.Applications })));
const Placements = lazy(() => import('@/pages/Placements').then(m => ({ default: m.Placements })));
const PlacementDetail = lazy(() => import('@/pages/PlacementDetail').then(m => ({ default: m.PlacementDetail })));
const ManagePostings = lazy(() => import('@/pages/ManagePostings').then(m => ({ default: m.ManagePostings })));
const PostingEditor = l¶»§q«^