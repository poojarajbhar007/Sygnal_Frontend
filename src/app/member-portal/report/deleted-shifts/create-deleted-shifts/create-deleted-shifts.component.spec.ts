import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateDeletedShiftsComponent } from './create-deleted-shifts.component';

describe('CreateDeletedShiftsComponent', () => {
  let component: CreateDeletedShiftsComponent;
  let fixture: ComponentFixture<CreateDeletedShiftsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateDeletedShiftsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateDeletedShiftsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
