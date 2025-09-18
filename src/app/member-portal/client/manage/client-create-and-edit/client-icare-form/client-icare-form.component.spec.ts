import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientIcareFormComponent } from './client-icare-form.component';

describe('ClientIcareFormComponent', () => {
  let component: ClientIcareFormComponent;
  let fixture: ComponentFixture<ClientIcareFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientIcareFormComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientIcareFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
