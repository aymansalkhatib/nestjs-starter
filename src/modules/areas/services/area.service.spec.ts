import { CityService } from 'modules/cities/services/city.service';

import { AreaEntity } from '../entities/area.entity';
import { AreaRepository } from '../repositories/area.repository';
import { AreaService } from './area.service';

describe('AreaService', () => {
  const area: AreaEntity = { id: 5, cityId: 1, nameEn: 'Center', nameAr: 'المركز' };
  const repository = {
    findPage: jest.fn(),
    findById: jest.fn(),
    existsByName: jest.fn(),
    create: jest.fn((data: object) => Promise.resolve({ id: 5, ...data })),
    update: jest.fn().mockResolvedValue(undefined),
    deleteById: jest.fn().mockResolvedValue(undefined),
  };
  const cityService = { assertExists: jest.fn() };
  const service = new AreaService(
    repository as unknown as AreaRepository,
    cityService as unknown as CityService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findById.mockResolvedValue(area);
    repository.existsByName.mockResolvedValue(false);
    cityService.assertExists.mockResolvedValue(undefined);
  });

  it('reports an area that does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findByIdOrFail(9)).rejects.toMatchObject({ code: 'AREA_NOT_FOUND' });
    await expect(service.delete(9)).rejects.toMatchObject({ code: 'AREA_NOT_FOUND' });
    expect(repository.deleteById).not.toHaveBeenCalled();
  });

  it('checks the city before anything else', async () => {
    cityService.assertExists.mockRejectedValue(new Error('no such city'));

    await expect(service.create(area)).rejects.toThrow('no such city');
    await expect(service.update(5, { cityId: 9 })).rejects.toThrow('no such city');
    expect(repository.existsByName).not.toHaveBeenCalled();
  });

  it.each([
    ['nameEn', 'AREA_NAME_EN_TAKEN'],
    ['nameAr', 'AREA_NAME_AR_TAKEN'],
  ])('refuses a %s already used in the city', async (field, code) => {
    repository.existsByName.mockImplementation((_city: number, name: object) =>
      Promise.resolve(field in name),
    );

    await expect(service.create(area)).rejects.toMatchObject({ code });
  });

  it('checks both names in the new city when an area moves', async () => {
    await service.update(5, { cityId: 2 });

    expect(repository.existsByName.mock.calls).toEqual([
      [2, { nameEn: 'Center' }, 5],
      [2, { nameAr: 'المركز' }, 5],
    ]);
    expect(repository.update).toHaveBeenCalledWith(5, { cityId: 2 });
  });
});
