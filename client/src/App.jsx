
import React, { useContext } from 'react';
import {
    Routes,
    Route,
    Navigate,
    Outlet
} from 'react-router-dom';

import Home from './pages/home.jsx';
import ApplyJob from './pages/ApplyJob.jsx';
import Applications from './pages/Applications.jsx';
import Dashboard from './pages/Dashboard.jsx';

import AddJob from './pages/AddJob.jsx';
import ManageJobs from './pages/ManageJobs.jsx';
import ViewApplications from './pages/ViewApplications.jsx';
import SavedJobs from './pages/SavedJobs.jsx';

import RecruiterLogin from './components/RecruiterLogin.jsx';
import { AppContext } from './context/AppContext.jsx';

import 'quill/dist/quill.snow.css';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Protect recruiter routes
const ProtectedRoute = () => {
    const { companyToken } = useContext(AppContext);

    return companyToken
        ? <Outlet />
        : <Navigate to="/" replace />;
};

const App = () => {

    const { showRecruiterLogin } = useContext(AppContext);

    return (
        <div>

            {/* Recruiter Login Popup */}
            {showRecruiterLogin && <RecruiterLogin />}

            {/* Toast Notifications */}
            <ToastContainer />

            <Routes>

                {/* Public User Routes */}
                <Route
                    path="/"
                    element={<Home />}
                />

                <Route
                    path="/apply-job/:id"
                    element={<ApplyJob />}
                />

                <Route
                    path="/applications"
                    element={<Applications />}
                />

                {/* Saved Jobs - Public Route */}
                <Route
                    path="/saved-jobs"
                    element={<SavedJobs />}
                />

                {/* Protected Recruiter Routes */}
                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/dashboard"
                        element={<Dashboard />}
                    >

                        <Route
                            index
                            element={
                                <Navigate
                                    to="manage-jobs"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="add-job"
                            element={<AddJob />}
                        />

                        <Route
                            path="manage-jobs"
                            element={<ManageJobs />}
                        />

                        <Route
                            path="view-applications"
                            element={<ViewApplications />}
                        />

                    </Route>

                </Route>

                {/* Unknown Route */}
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>

        </div>
    );
};

export default App;
