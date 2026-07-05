import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TracksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const tracks = await this.prisma.track.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { questions: true } } },
    });

    return tracks.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      group: t.group,
      description: t.description,
      questionCount: t._count.questions,
    }));
  }
}
