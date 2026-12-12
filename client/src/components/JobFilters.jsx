
import React from 'react'

const JobFilters = ({ jobs = [], filters, setFilters }) => {

    const locations = [
        ...new Set(jobs.map(job => job.location).filter(Boolean))
    ].sort()

    const categories = [
        ...new Set(jobs.map(job => job.category).filter(Boolean))
    ].sort()

    const levels = [
        ...new Set(jobs.map(job => job.level).filter(Boolean))
    ].sort()

    const updateFilter = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value
        }))
    }

    const resetFilters = () => {
        setFilters({
            location: '',
            category: '',
            level: '',
            minSalary: ''
        })
    }

    return (
        <div className="bg-white border border-violet-100 rounded-2xl p-5 sm:p-6 shadow-sm mb-8">

            <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-bold text-gray-900">
                    🔍 Filter Jobs
                </h2>

                <button
                    type="button"
                    onClick={resetFilters}
                    className="text-violet-600 hover:text-indigo-700 font-medium text-sm"
                >
                    Clear All
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                {/* Location */}
                <div>
                    <label className="text-sm font-medium text-gray-700">
                        Location
                    </label>

                    <select
                        value={filters.location}
                        onChange={(e) =>
                            updateFilter('location', e.target.value)
                        }
                        className="w-full mt-2 border border-gray-200 rounded-xl px-3 py-3 bg-gray-50 text-gray-700 outline-none focus:border-violet-500"
                    >
                        <option value="">All Locations</option>

                        {locations.map(location => (
                            <option key={location} value={location}>
                                {location}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Job Category */}
                <div>
                    <label className="text-sm font-medium text-gray-700">
                        Job Category
                    </label>

                    <select
                        value={filters.category}
                        onChange={(e) =>
                            updateFilter('category', e.target.value)
                        }
                        className="w-full mt-2 border border-gray-200 rounded-xl px-3 py-3 bg-gray-50 text-gray-700 outline-none focus:border-violet-500"
                    >
                        <option value="">All Categories</option>

                        {categories.map(category => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Experience Level */}
                <div>
                    <label className="text-sm font-medium text-gray-700">
                        Experience Level
                    </label>

                    <select
                        value={filters.level}
                        onChange={(e) =>
                            updateFilter('level', e.target.value)
                        }
                        className="w-full mt-2 border border-gray-200 rounded-xl px-3 py-3 bg-gray-50 text-gray-700 outline-none focus:border-violet-500"
                    >
                        <option value="">All Levels</option>

                        {levels.map(level => (
                            <option key={level} value={level}>
                                {level}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Minimum Salary */}
                <div>
                    <label className="text-sm font-medium text-gray-700">
                        Minimum Salary
                    </label>

                    <input
                        type="number"
                        min="0"
                        value={filters.minSalary}
                        onChange={(e) =>
                            updateFilter('minSalary', e.target.value)
                        }
                        placeholder="Enter minimum salary"
                        className="w-full mt-2 border border-gray-200 rounded-xl px-3 py-3 bg-gray-50 text-gray-700 outline-none focus:border-violet-500"
                    />
                </div>

            </div>
        </div>
    )
}

export default JobFilters
