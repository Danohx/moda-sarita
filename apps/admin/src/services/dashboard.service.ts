import { dashboardApi, type DashboardQuery } from "@shared/api/dashboard.api";

export const dashboardService = {
  async getData(query?: DashboardQuery) {
    const { data } = await dashboardApi.getData(query);
    return data;
  },
};
