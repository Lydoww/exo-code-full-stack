import type { ChartPoint, EventItem } from "@exercise/types"
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Code,
  Group,
  Stack,
  Table,
  Text,
  Title,
  Modal,
  TextInput,
  Textarea,
} from "@mantine/core"
import { useEffect, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { QueryWrapper } from "./QueryWrapper"
import {
  useChartQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
} from "./queries"

import { useForm } from "@mantine/form"
import { zodResolver } from "mantine-form-zod-resolver"
import { z } from "zod"

const eventFormSchema = z.object({
  title: z.string().min(1).max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(800).optional(),
})

const ORG_ID = "org_demo"

const getPointValueForDate = (points: ChartPoint[], date: string) => {
  const exactMatch = points.find((point) => point.date === date)
  if (exactMatch) return exactMatch.value
  return points[points.length - 1]?.value ?? 0
}

export const EventChartExercisePage = () => {
  const query = useChartQuery(ORG_ID)

  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null)
  const [createDate, setCreateDate] = useState<string | null>(null)

  const createMutation = useCreateEventMutation(ORG_ID)
  const updateMutation = useUpdateEventMutation(ORG_ID)

  const editForm = useForm({
    validate: zodResolver(eventFormSchema),
    initialValues: { title: "", date: "", notes: "" },
  })

  const createForm = useForm({
    validate: zodResolver(eventFormSchema),
    initialValues: { title: "", date: createDate ?? "", notes: "" },
  })

  const openEditFlow = (event: EventItem) => {
    setEventToEdit(event)
    editForm.setValues({
      title: event.title,
      date: event.date,
      notes: event.notes ?? "",
    })
  }

  useEffect(() => {
    if (createDate) createForm.setFieldValue("date", createDate)
  }, [createDate])

  return (
    <QueryWrapper
      query={query}
      errorAlert={{
        title: "Could not load exercise data",
        message: "Ensure the backend is running and the database is seeded.",
      }}
    >
      {({ data }) => {
        const eventMarkers = data.events.map((event) => ({
          event,
          value: getPointValueForDate(data.points, event.date),
        }))

        return (
          <Stack gap="md">
            <Stack gap={2}>
              <Title order={2}>Event from Chart Exercise</Title>
              <Text c="dimmed" size="sm">
                Build create/edit event flows directly from chart interactions.
              </Text>
            </Stack>

            <Alert color="blue" title="Scope">
              <Stack gap={4}>
                <Text size="sm">
                  Applicants must implement create and edit event flows across
                  frontend and backend.
                </Text>
                <Text size="sm">
                  Starter endpoints are exposed at <Code>POST /api/events</Code>{" "}
                  and <Code>PATCH /api/events/:eventId</Code>.
                </Text>
                <Text size="sm">
                  No annotation logic is included in this starter on purpose.
                </Text>
              </Stack>
            </Alert>

            <Card withBorder radius="md" p="md">
              <Stack gap="xs">
                <Group justify="space-between">
                  <Title order={4}>30-day trend</Title>
                  <Badge>{data.org.name}</Badge>
                </Group>
                <Text size="sm" c="dimmed">
                  Click any point on the line to start creating an event. Click
                  orange markers to edit an event.
                </Text>
                <Group gap="sm">
                  <Badge variant="light" w="fit-content">
                    Selected point:
                  </Badge>
                  {eventToEdit && (
                    <Badge variant="light" color="orange" w="fit-content">
                      Editing: {eventToEdit.title}
                    </Badge>
                  )}
                </Group>
              </Stack>

              <Box w="100%" h={340}>
                <ResponsiveContainer>
                  <BarChart data={data.points}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" minTickGap={24} />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      onClick={(data: any) => setCreateDate(data.date)}
                      type="monotone"
                      dataKey="value"
                      strokeWidth={2}
                    />
                    {eventMarkers.map(({ event, value }) => (
                      <ReferenceDot
                        key={event.id}
                        x={event.date}
                        y={value}
                        r={6}
                        onClick={() => openEditFlow(event)}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>

            <Card withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={5}>Current events</Title>
                {data.events.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    No events yet.
                  </Text>
                ) : (
                  <Table striped highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Date</Table.Th>
                        <Table.Th>Title</Table.Th>
                        <Table.Th>Notes</Table.Th>
                        <Table.Th>Action</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {data.events.map((event) => (
                        <Table.Tr key={event.id}>
                          <Table.Td>{event.date}</Table.Td>
                          <Table.Td>{event.title}</Table.Td>
                          <Table.Td>{event.notes ?? "-"}</Table.Td>
                          <Table.Td>
                            <Button
                              size="xs"
                              variant="light"
                              onClick={() => openEditFlow(event)}
                            >
                              Edit
                            </Button>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                )}
              </Stack>
            </Card>
            <Modal
              opened={eventToEdit !== null}
              onClose={() => {
                setEventToEdit(null)
                editForm.reset()
              }}
              title="Edit event"
            >
              <form
                onSubmit={editForm.onSubmit((values) => {
                  updateMutation.mutate(
                    { eventId: eventToEdit!.id, orgId: ORG_ID, ...values },
                    {
                      onSuccess: () => {
                        setEventToEdit(null)
                        editForm.reset()
                      },
                    },
                  )
                })}
              >
                <TextInput label="Title" {...editForm.getInputProps("title")} />
                <TextInput label="Date" {...editForm.getInputProps("date")} />
                <Textarea label="Notes" {...editForm.getInputProps("notes")} />
                <Button
                  type="submit"
                  mt="sm"
                  loading={updateMutation.isPending}
                >
                  Save
                </Button>
              </form>
            </Modal>

            <Modal
              opened={createDate !== null}
              onClose={() => {
                setCreateDate(null)
                createForm.reset()
              }}
              title="Create event"
            >
              <form
                onSubmit={createForm.onSubmit((values) => {
                  createMutation.mutate(
                    { orgId: ORG_ID, ...values },
                    {
                      onSuccess: () => {
                        setCreateDate(null)
                        createForm.reset()
                      },
                    },
                  )
                })}
              >
                <TextInput
                  label="Title"
                  {...createForm.getInputProps("title")}
                />
                <TextInput label="Date" {...createForm.getInputProps("date")} />
                <Textarea
                  label="Notes"
                  {...createForm.getInputProps("notes")}
                />
                <Button
                  type="submit"
                  mt="sm"
                  loading={createMutation.isPending}
                >
                  Save
                </Button>
              </form>
            </Modal>
          </Stack>
        )
      }}
    </QueryWrapper>
  )
}
