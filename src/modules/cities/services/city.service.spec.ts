import { CityEntity } from '../entities/city.entity';
import { CityRepository } from '../repositories/city.repository';
import { CityService } from './city.service';

describe('CityService', () => {
  const city: CityEntity = { id: 1, nameEn: 'Homs', nameAr: 'حمص' };
  const repository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    existsById: jest.fn(),
    existsByName: jest.fn(),
    create: jest.fn((data: object) => Promise.resolve({ id: 1, ...data })),
    update: jest.fn().mockResolvedValue(undefined),
    deleteById: jest.fn(),
  };
  const service = new CityService(repository as unknown as CityRepository);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findById.mockResolvedValue(city);
    repository.existsById.mockResolvedValue(true);
    repository.existsByName.mockResolvedValue(false);
    repository.deleteById.mockResolvedValue(undefined);
  });

  it('lists the cities', async () => {
    repository.findAll.mockResolvedValue([city]);

    await expect(service.findAll()).resolves.toEqual([city]);
  });

  it('reports a city that does not exist', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsById.mockResolvedValue(false);
    const notFound = { code: 'CITY_NOT_FOUND' };

    await expect(service.findByIdOrFail(9)).rejects.toMatchObject(notFound);
    await expect(service.assertExists(9)).rejects.toMatchObject(notFound);
    await expect(service.update(9, { nameEn: 'x' })).rejects.toMatchObject(notFound);
    await expect(service.delete(9)).rejects.toMatchObject(notFound);
  });

  it.each([
    ['nameEn', 'CITY_NAME_EN_TAKEN'],
    ['nameAr', 'CITY_NAME_AR_TAKEN'],
  ])('refuses a %s that another city has', async (field, code) => {
    repository.existsByName.mockImplementation((name: object) => Promise.resolve(field in name));

    await expect(service.create(city)).rejects.toMatchObject({ code });
    await expect(service.update(1, { [field]: 'x' })).rejects.toMatchObject({ code });
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('checks only the names being changed, ignoring the city itself', async () => {
    await service.update(1, { nameEn: 'Hims' });

    expect(repository.existsByName.mock.calls).toEqual([[{ nameEn: 'Hims' }, 1]]);
    expect(repository.update).toHaveBeenCalledWith(1, { nameEn: 'Hims' });
  });

  it.each(['23503', '23001'])('explains why a city in use stays (%s)', async (code) => {
    repository.deleteById.mockRejectedValue(Object.assign(new Error('referenced'), { code }));

    await expect(service.delete(1)).rejects.toMatchObject({ code: 'CITY_CANNOT_DELETE_IN_USE' });
  });

  it('passes on any other failure of the database', async () => {
    repository.deleteById.mockRejectedValue(new Error('offline'));

    await expect(service.delete(1)).rejects.toThrow('offline');
  });
});
