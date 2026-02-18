import {
  CreateEventRequest,
  UpdateEventRequest,
  type ChartApiResponse,
} from "@exercise/types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiClient } from "./apiClient"
import { showNotification } from "@mantine/notifications"

export const useChartQuery = (orgId: string) => {
  return useQuery({
    queryKey: ["chart", orgId],
    queryFn: async () => {
      const response = await apiClient.get<ChartApiResponse>("/api/chart", {
        params: { orgId },
      })
      return response.data
    },
  })
}

export const useCreateEventMutation = (orgId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: CreateEventRequest) => {
      const response = await apiClient.post("/api/events", body)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chart", orgId] })
      showNotification({
        title: "Event created",
        message: "The event has been saved",
        color: "green",
      })
    },
    onError: () => {
      showNotification({
        title: "Error",
        message: "Failed to create the event",
        color: "red",
      })
    },
  })
}

export const useUpdateEventMutation = (orgId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({eventId, ...body}: UpdateEventRequest & {eventId: string}) => {
      const response = await apiClient.patch(`/api/events/${eventId}`, body)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chart", orgId] })
      showNotification({
        title: "Event modified",
        message: "The event has been edited",
        color: "green",
      })
    },
    onError: () => {
      showNotification({
        title: "Error",
        message: "Failed to edit the event",
        color: "red",
      })
    },
  })
}

