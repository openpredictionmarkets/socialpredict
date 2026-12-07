import React from 'react';
import { Route, Routes, Navigate } from 'react-router';
import { useAuth } from './AuthContent';
import ChangePassword from '../pages/changepassword/ChangePassword';
import Profile from '../pages/profile/Profile';
import Markets from '../pages/markets/Markets';
import Create from '../pages/create/Create';
import About from '../pages/about/About';
import Stats from '../pages/stats/Stats';
import Home from '../pages/home/Home';
import MarketDetails from '../pages/marketDetails/MarketDetails';
import MarketGroupDetails from '../pages/marketGroupDetails/MarketGroupDetails';
import User from '../pages/user/User';
import Style from '../pages/style/Style';
import AdminDashboard from '../pages/admin/AdminDashboard';
import NotFound from '../pages/notfound/NotFound';
import useFrontendConfig from '../hooks/useFrontendConfig';

const AppRoutes = () => {
  const auth = useAuth();

  const isLoggedIn = !!auth.username;
  const isRegularUser = isLoggedIn && auth.usertype !== 'ADMIN';
  const { frontendConfig } = useFrontendConfig();
  const isModeratorMode = frontendConfig?.game?.mode === 'moderator';
  const isActiveModerator = auth.usertype === 'MODERATOR' && auth.moderatorStatus === 'active';
  const isSuspendedModerator = auth.usertype === 'MODERATOR' && auth.moderatorStatus === 'suspended';
  const canCreateMarket = isRegularUser && !isSuspendedModerator && (!isModeratorMode || isActiveModerator);
  const mustChangePassword = isLoggedIn && auth.changePasswordNeeded;
  const renderAdminDashboard = (props = {}) => (
    isLoggedIn && mustChangePassword ? (
      <Navigate replace to='/changepassword' />
    ) : isLoggedIn && auth.usertype === 'ADMIN' ? (
      <AdminDashboard {...props} />
    ) : (
      <Navigate replace to='/' />
    )
  );

  return (
    <Routes>
      {/* Stylepage */}
      <Route path='/style' element={<Style />} />

      {/* Public Routes */}
      <Route path='/about' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <About />
        )
      } />
      <Route path='/markets/topic/:slug' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <Markets />
        )
      } />
      <Route path='/markets/group/:groupId' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <MarketGroupDetails />
        )
      } />
      <Route path='/markets/:marketId' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <MarketDetails />
        )
      } />
      <Route path='/markets' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <Markets />
        )
      } />
      <Route path='/polls' element={<Navigate replace to='/' />} />
      <Route path='/user/:username' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <User />
        )
      } />
      <Route path='/stats' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <Stats />
        )
      } />

      {/* Private Routes for Regular Users Only */}
      <Route path='/changepassword' element={isLoggedIn ? <ChangePassword /> : <Navigate replace to='/' />} />
      <Route path='/create' element={
        !isLoggedIn ? (
          <Navigate replace to='/' />
        ) : mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : canCreateMarket ? (
          <Create />
        ) : (
          <Navigate replace to='/' />
        )
      } />
      <Route path='/notifications' element={<Navigate replace to='/' />} />
      <Route path='/profile' element={isRegularUser ? <Profile /> : <Navigate replace to='/' />} />

      {/* Admin Routes */}
      <Route path='/admin/markets/review' element={renderAdminDashboard({ defaultTab: 'Review Markets', defaultReviewTab: 'Pending Review' })} />
      <Route path='/admin/markets/stewardship' element={renderAdminDashboard({ defaultTab: 'Review Markets', defaultReviewTab: 'Stewardship' })} />
      <Route path='/admin/markets/amendments' element={renderAdminDashboard({ defaultTab: 'Review Markets', defaultReviewTab: 'Description Amendments' })} />
      <Route path='/admin/markets/answer-additions' element={renderAdminDashboard({ defaultTab: 'Review Markets', defaultReviewTab: 'Answer Additions' })} />
      <Route path='/admin/markets/tags' element={renderAdminDashboard({ defaultTab: 'Review Markets', defaultReviewTab: 'Tags' })} />
      <Route path='/admin/users' element={renderAdminDashboard({ defaultTab: 'User Governance' })} />
      <Route path='/admin/users/add' element={renderAdminDashboard({ defaultTab: 'User Governance', defaultUserTab: 'Add User' })} />
      <Route path='/admin/cms' element={renderAdminDashboard({ defaultTab: 'CMS' })} />
      <Route path='/admin' element={renderAdminDashboard()} />

      {/* Home Route */}
      <Route path='/' element={
        isLoggedIn && mustChangePassword ? (
          <Navigate replace to='/changepassword' />
        ) : (
          <Home />
        )
      } />

      {/* 404 Route - This should be the last route */}
      <Route path='*' element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
